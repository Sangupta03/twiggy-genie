# Architecture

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
