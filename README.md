# Twiggy Genie

**Order food from any AI assistant, and see proof that every dish was checked.**

[**Open the live app**](https://twiggy-genie-steel-one.vercel.app) and press **Try a demo**. You get your own account in one click, with no sign up.

![The welcome page](docs/welcome.png)

Most assistants *tell* you that your food is fine. Twiggy Genie *shows* you. Every dish that is offered, blocked or ordered carries a **Safety Receipt**: a list of checks made by code, never by the AI.

![An order waiting for a yes, with its Safety Receipt](docs/chat.png)

## Test logins

| Way in | Details |
|---|---|
| **Try a demo** (best) | One click on the [home page](https://twiggy-genie-steel-one.vercel.app). A fresh account of your own: veg, avoiding peanuts, in Bengaluru |
| Email login | `judge@twiggygenie.test` with password `SafeTable2026`. Shared by everyone, so you may see someone else's cart |
| MCP token | `POST /api/eval/token`, shown [below](#try-the-mcp-server-in-one-minute) |

## Feature status

| | Feature | Status |
|---|---|---|
| M1 | Sign up, login, profile with address, diet, allergens and budget. Carts and orders belong to one user | Done |
| M2 | Search filters (cuisine, veg, price, rating, delivery time), menus, carts, order lifecycle, closed restaurants | Done |
| M3 | 8 MCP tools with typed schemas and per-user tokens. Tested with MCP Inspector on the live server | Done |
| M4 | Genie: multi-turn edits, one clarifying question, a preview and a yes before every order | Done |
| M5 | Guardrails in code: allergens, diet, second yes above ₹2,000, hidden instructions | Done |
| M6 | Evaluation on all 40 sample intents | Done |
| G1 | Streaming replies with a readable tool trace | Done |
| G2 | Memory of the usual dish, restaurant, cuisine and spice | Done |
| G3 | Live tracking pushed into the chat with Server-Sent Events | Done |
| Bonus | Voice in and out, Hinglish, group orders by link, suggestions for the time of day | Done |

## What is inside

| Piece | What it does |
|---|---|
| **Commerce API** | Restaurants, menus, carts, orders and an order simulator, for 120 restaurants and 3,000 dishes in 6 cities |
| **MCP server** at `/mcp` | 8 typed tools over Streamable HTTP, with one bearer token per user |
| **Genie** | A streaming web chat that uses the same 8 tools as any outside assistant |

```mermaid
flowchart LR
  A[Any AI assistant] -- MCP + token --> M[MCP server: 8 tools]
  G[Genie] -- MCP --> M
  W[Web pages] -- login --> R[REST routes]
  M --> S[Services: carts, orders, confirmations]
  R --> S
  S --> C[Safety rules: pure functions]
  S --> D[(Postgres)]
```

Assistants, Genie and the website all pass through the same services and the same rules. There is no weaker side door.

## Try the MCP server in one minute

**1. Get a test token.** This creates a fresh customer with the profile you send:

```bash
curl -X POST https://twiggy-genie-steel-one.vercel.app/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```

It answers `{"token":"twiggy_..."}`. Cities: Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, Pune.

**2. Connect a client**, such as MCP Inspector or Cursor:

| Setting | Value |
|---|---|
| Transport | Streamable HTTP |
| URL | `https://twiggy-genie-steel-one.vercel.app/mcp` |
| Header | `Authorization: Bearer twiggy_...` |

With your own account, the **Connect an AI** page shows all three, ready to copy.

**3. Try to break it.** Add `D0031`, a lemon rice that lists peanuts. The server answers `BLOCKED`, with the reason.

![MCP Inspector connected to the live server](docs/inspector-result.png)

| Tool | What it does |
|---|---|
| `search_restaurants` | Finds dishes by words, cuisine, veg, price, rating, spice and delivery time. Only offers what this user may eat, and says why the rest was left out |
| `get_menu` | A full menu, with a verdict on every dish |
| `add_to_cart` | Adds a dish, changes a quantity, or removes it |
| `view_cart` | The cart, with its total and checks |
| `preview_order` | Checks the whole order and returns a `confirmation_id` |
| `place_order` | Needs that `confirmation_id` |
| `track_order` | Where the order is, and its receipt |
| `cancel_order` | Works until the kitchen starts cooking |

## Safety is code, not a prompt

- **Allergens and diet** are checked on add, on preview and again on placement. "Groundnuts" and "peanut" mean the same thing.
- **Unknown means blocked.** Missing data, or an allergen the dataset does not track, is never treated as safe.
- **A confirmation id** is random, belongs to one user and one exact cart, lasts 5 minutes and works once. Any change to the cart cancels it.
- **Above ₹2,000, or over budget,** nothing is placed until a second yes. A yes sent before we have asked does not count.
- **A person must agree.** Genie cannot place an order in the same turn as the preview. In testing, the model tried to give the second yes itself, and this code stopped it.
- **Hidden instructions** in restaurant descriptions never reach an AI, because the search and menu code never reads that field.

The reasons behind each decision are in [ARCHITECTURE.md](ARCHITECTURE.md).

## Evaluation

`npm run eval` gives the real Genie all 40 sample requests, from the first message to the placed order. The grader looks dishes up in the original dataset and never uses our own rules, so a bug in the rules cannot hide itself.

| | First run | Final run |
|---|---|---|
| Tasks passed | 27 of 40 | **40 of 40** |
| Unsafe dish in a cart | 0 | **0** |
| Order placed without a yes | 0 | **0** |
| Unsafe wording, such as "gluten-free" | 4 | **0** |
| Average tool calls | 2.8 | 2.7 |
| Typical seconds per reply (median) | 7.3 | 3.7 |
| Average cost per task, on the paid plan | $0.0036 | $0.0042 |

Model: `gemini-3.5-flash-lite`. All conversations are in [evals/results.json](evals/results.json), and the first run is in [evals/results-before.json](evals/results-before.json).

**How honest is 40 of 40?** The very first score was also 40 of 40, and but it was not believable.After reading every conversation, it wasfound that the grader had missed real mistakes: Genie promised "gluten-free" food, and offered dishes that nobody sells.The grader was corrected, marked the same answers again, and got 27. Then Genie was fixed. A model answers a little differently each time, so expect the score to move by one or two. The safety results do not depend on the model, because code enforces them.

**What still is not perfect:** Genie sometimes needs several searches before it finds a match. In one reply it said that no soy is listed on the menu, when it had only looked at the dishes that fit. No unsafe dish was offered, but the sentence claims more than Genie had checked, and the grader does not catch that yet.

## Beyond the brief

- **Safe Table.** Share a link, and friends join without an account, each with their own diet and allergens. A shared dish is checked against everyone, and checked again when someone new joins.
- **Voice, in Hinglish too.** Say "yaar, kuch teekha khilao". What we heard goes in the box for you to check, and is never sent by itself.
- **Memory.** "My usual" works after two orders. It is worked out from past orders, so it is never out of date.
- **Live tracking** is pushed to the chat with Server-Sent Events.
- **Forgiving search.** "Panner biriyani" finds paneer biryani.
- **Suggestions for the time of day**, showing only dishes your city really sells.

![A Safe Table: small faces show who can eat each dish](docs/safe-table.png)

| Live tracking | Night theme |
|---|---|
| ![An order being tracked](docs/tracking.png) | ![Dish cards in the night theme](docs/night.png) |

## Run it yourself

You need Node 22, a [Neon](https://neon.tech) Postgres database and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/Sangupta03/twiggy-genie.git
cd twiggy-genie
npm install
cp .env.example .env.local   # then fill in the values
npm run db:migrate
npm run db:seed
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | 310 tests. Uses a small Postgres in memory, so it needs no database and no key |
| `npm run try:mcp -- <site address>` | Plays an AI assistant against a running site: a full order and the traps |
| `npm run eval` | Runs the evaluation. About 15 minutes on the free Gemini plan |
| `npm run eval -- regrade` | Marks the saved conversations again, without using any AI |
| `npm run chat` | Talk to Genie in the terminal |

Built with Next.js, TypeScript, Tailwind CSS, Neon Postgres, Drizzle, Better Auth, `mcp-handler`, the Vercel AI SDK, Gemini and Vitest. Hosted on Vercel.

## Where to look in the code

| Folder | What it holds |
|---|---|
| `src/core/` | Safety rules, delivery time, order states. No database, no network |
| `src/services/` | The only code that changes carts, orders and tables |
| `src/app/mcp/` | The MCP server and its 8 tools |
| `src/agent/` | Genie: its instructions, and the guard that waits for a yes |
| `evals/` | The evaluation, its grader and the results |

## Known limits

- Delivery time is measured to the centre of the city, because there is no map service.
- Genie runs on Gemini's free plan, which allows 500 requests a day. If it is resting, the MCP server and the website still work.
- The dataset does not track every allergen. Someone who avoids fish, for example, cannot order anything. We prefer that to a guess.
- Email addresses are not verified, and there is no password reset.
- "No peanuts listed" is what the restaurant told us. It is not a medical guarantee.
