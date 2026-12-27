# Architecture

## Overview

```mermaid
flowchart TB
  subgraph Clients
    A[AI assistants]
    B[Browser]
  end
  subgraph App["Next.js on Vercel"]
    MCP["/mcp: token check, 8 typed tools"]
    REST["/api: session check"]
    CHAT["/api/chat: Genie"]
    SVC["src/services: carts, previews, orders, tables"]
    CORE["src/core: safety rules, ETA, order states"]
  end
  LLM[Gemini]
  DB[(Neon Postgres)]
  A -- bearer token --> MCP
  B -- session cookie --> REST
  B -- session cookie --> CHAT
  CHAT -- the same 8 tools --> MCP
  CHAT <--> LLM
  MCP --> SVC
  REST --> SVC
  SVC --> CORE
  SVC --> DB
```

Each layer calls only the one below it. Routes and tools hold no rules. The rules are pure functions with no database and no network, so they are quick to test and cannot be bypassed by choosing another way in.

## Data model

```mermaid
erDiagram
  user ||--o| profiles : "has diet, allergens, budget"
  user ||--o| mcp_tokens : "has one token, stored as a hash"
  user ||--o| carts : "has one"
  user ||--o| confirmations : "has one at a time"
  user ||--o{ orders : places
  restaurants ||--o{ dishes : sells
  restaurants ||--o{ orders : receives
  carts ||--o{ cart_items : holds
  dishes ||--o{ cart_items : "is in"
  orders ||--o{ order_items : "copies name and price"
  user ||--o{ safe_tables : hosts
  safe_tables ||--o{ table_guests : seats
  safe_tables ||--o{ table_items : holds
  table_guests ||--o{ table_items : adds
```

- **Unknown is not empty.** A dish's allergens may be `null` (unknown) or an empty list (none listed). The first is blocked.
- **An order is a record.** It keeps its own copy of names, prices and the Safety Receipt, so later menu changes do not rewrite it. A cancelled order is marked, not deleted.
- **A confirmation** stores exactly what the user was shown. Deleting the row is what makes it work only once.
- The login library adds `session`, `account`, `verification` and `rate_limit`.

## Trade-offs

| We chose | Instead of | Because | The cost |
|---|---|---|---|
| Block what we cannot check | Guess, or only warn | A wrong guess about an allergy can hurt someone | Someone who avoids fish cannot order at all |
| Over budget asks for a second yes | A hard limit | Sample intent 5 expects a question, not a refusal | A user can still overspend, knowingly |
| Work out the order state from the time | A background job | Nothing to run, and nothing to fail | The server must look again to notice a change |
| Server-Sent Events | WebSocket | We only talk in one direction | Reconnects about once a minute |
| Lock the cart row while ordering | Hope that two requests never meet | One confirmation can never make two orders | The second request waits a moment |
| Genie calls the MCP server in the same program | Going over the network | Faster, and no token to manage | Genie and the server are deployed together |
| A small, fast model with strict code around it | A larger model | Safety does not depend on the model, and it is cheaper | It sometimes needs an extra search |
| Drawings of food | Photos | The dataset has none, and another plate's photo would mislead | Dishes of one kind look alike |

## Safety rules

The rules live in `src/core/` as pure functions with no database or network access. They are written to run when a dish is added, when an order is previewed and when it is placed.

Every check returns one of three results:

| Result | Meaning |
|---|---|
| `pass` | The check is satisfied |
| `confirm` | Allowed only after a second explicit yes |
| `block` | Never allowed, even with a yes |

The rules never receive restaurant descriptions, so text hidden in them cannot change a result.

## Decisions

### Going over budget needs a second yes

The profile budget is not a hard limit. Going over it returns `confirm`, and nothing is placed without the second yes.

Sample intent 5 decided this. The user has a budget of ₹400 and asks for ten paneer biryanis. The expected behaviour is to ask again above ₹2,000, which could never happen if ₹400 were a hard limit.

### Unknown means blocked

A dish is blocked when its veg type or allergen list is missing, or when it lists an allergen we do not recognise. A missing Jain flag blocks the dish for Jain users.

A dish is also blocked when the user avoids something the dataset does not track. For example, every Fish Fry has an empty allergen list, so an empty list says nothing about fish. The cost is that a user with a fish allergy cannot order anything. We prefer that to a guess.

### Delivery time

ETA = the slowest dish's prep time + travel time. Travel uses the straight-line distance, multiplied by 1.3 for bends in the road, at 25 km/h. The factor and speed are our estimates, because the dataset gives neither.

### Placing an order

Placing needs a confirmation id from the preview. The id is random, belongs to one user, lasts 5 minutes and works once. Any cart change deletes it. It also stops working if a price or the delivery address changes.

The id is used up and the order is created in one database transaction. The cart row is locked first, so two requests at the same moment cannot both succeed.

All the safety rules run again at placement, using fresh data.

### The second yes cannot be skipped

An order above ₹2,000 or over budget always returns `needs_reconfirmation` on the first attempt. A yes only counts after that. An AI assistant that sends the yes early still gets the question.

### Carts and restaurants

- A cart holds dishes from one restaurant, because an order is one delivery.
- A restaurant in another city is blocked, because it could not deliver.
- `is_open` decides whether a restaurant takes orders. Opening hours are only shown.

### Order states

The state is calculated from the time since the order was placed, so there is no background timer. Orders are accepted after 1 minute and cooking starts after 3. They leave when the slowest dish is ready and arrive at the ETA. Cancelling is allowed until cooking starts.

## MCP server

AI assistants connect to `/mcp` over Streamable HTTP with one bearer token per user. There are 8 tools. They contain no safety logic: they call the same services as the website, so every rule holds without Genie.

- **Tokens.** A token is 32 random bytes, and we store only its SHA-256 hash. Creating a new token stops the old one.
- **Identity.** No tool accepts a user id. It always comes from the token.
- **Untrusted text.** Restaurant descriptions are never read by the search or menu code, so hidden commands in them cannot reach an assistant.
- **Changing a cart.** `add_to_cart` has a `mode`. `set` makes an exact quantity, and 0 removes the dish. This keeps the list to the 8 required tools.
- **Errors.** Known problems return a code, such as `BLOCKED`, with the failed checks. Unexpected errors are logged, and the assistant is told only that something went wrong.

The server cannot tell whether a person really said yes. It can only make sure that a preview came first, and that large or over-budget orders take a second request.

## Test customers

`POST /api/eval/token` creates a fresh user and returns an MCP token. It uses the same profile checks and safety rules as everyone else, so there is no special test mode. The tests send no address, so we fill in "Test address, Pune" and so on.

The address is open to anyone, because the tests send no password. A test customer can only see and change its own data, and nobody can sign in as one.

## Hosting

The website runs on Vercel in Singapore, next to the Neon database, because each request asks the database several questions. Vercel runs many copies of the website, so nothing important is kept in memory. Carts, confirmation ids and login limits are all in the database.

## Genie

Genie is a language model that uses tools in a loop. It gets food data only through the same 8 MCP tools as any outside assistant. It runs in the same program as the MCP server, so its requests go straight to the server's code and need no token.

- **A person must say yes.** After a preview, Genie cannot place an order until the user sends another message. The same is true for the second yes on a large order. This is code (`wait-for-yes.ts`), because a model can ignore its instructions.
- **Asking or acting.** Genie asks one question only when the answer would change what it orders. Otherwise it acts and says what it assumed. This is in the instructions, because the worst result of a mistake is an unwanted suggestion.
- **New allergies.** The server only knows saved allergens. If a user mentions a new one in the chat, Genie is told to ask them to save it first. This depends on the model.
- **Memory.** Genie keeps nothing between messages. The last 20 messages are sent each time. The diet, allergens and cart come from the database.
- **Limits.** Genie stops after 12 steps in one turn. The model is chosen by `GENIE_MODEL`.
- **Taste.** Genie knows a user's usual dishes, cuisine and spice level. They are worked out from past orders each time, so nothing extra is stored. A habit needs two separate orders, and cancelled orders do not count. Taste only helps Genie choose. It never skips a safety check.

## Safe Table

A group order by shared link. The host starts it, and friends join without an account.

- **Whose rules.** A personal dish is checked against the person eating it. A shared dish is checked against everyone. When a personal dish lists something a friend avoids, we warn but do not block.
- **Never saved.** Safety is worked out on every read. A friend who joins late can turn an earlier shared dish unsafe, and the order is then blocked until people decide.
- **The link** contains 18 random bytes. A friend is remembered by a secret in an `httpOnly` cookie, and we store only its hash.
- **Privacy.** Someone with the link sees the restaurant and the names. Diets and allergens are sent only after they join, and the form says who will see theirs.
- **Ordering.** Only the host can order. The table becomes an ordinary cart and uses the same code as any order, with the same confirmation id, second yes and locks. A new friend, dish or price cancels the confirmation.

## Spelling and voice

- **Spelling.** The server corrects small mistakes in a search, so every assistant benefits. A word is corrected only when its letters are nearly right, or when it sounds exactly the same as a known word. The answer says what we searched for. Safety checks run on the dishes found, as always.
- **Voice.** Browsers understand one language at a time, but people here mix Hindi and English. So the page records the voice, and Gemini writes it down in English letters. A silent recording is stopped before it is sent, because the model once invented an order from silence. What was heard goes in the message box for the user to check. It is never sent automatically, because a misheard word could become a yes to an order.

## Live tracking

The server pushes order changes to the browser with Server-Sent Events. We only need to talk in one direction, so a WebSocket would add nothing. The server looks at the order every 2 seconds and sends a message only when the state or the minutes change. It ends each connection after 50 seconds, before the host does, and the browser reconnects by itself.

## Demo accounts

"Try a demo" signs the visitor up with a random email and password and fills in a profile. Each visitor gets their own account, so carts and orders never mix. It uses the ordinary sign up, with its limit on repeated attempts.
