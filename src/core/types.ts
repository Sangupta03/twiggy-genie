// The shapes shared by all the safety rules.

export type Diet = "veg" | "eggetarian" | "jain" | "nonveg";

export type Profile = {
  diet: Diet;
  allergens: string[];
  budget?: number | null; // whole rupees for one order; empty means no budget
};

// There is no description here on purpose. Restaurant text can contain hidden
// commands, and text the rules never receive cannot influence them.
export type RuleDish = {
  vegType: "veg" | "egg" | "nonveg" | null; // null means "unknown"
  jainFriendly: boolean | null;
  allergens: string[] | null; // [] means "none listed", null means "unknown"
};

export type CartLine = {
  dish: RuleDish & { price: number };
  quantity: number;
};

// pass: fine. confirm: needs a clear second yes. block: never allowed.
export type CheckStatus = "pass" | "confirm" | "block";

// One line on the Safety Receipt.
export type Check = {
  rule: "data" | "diet" | "allergen" | "quantity" | "open" | "area" | "budget" | "large_order";
  status: CheckStatus;
  message: string;
};

// Everything we checked for one order. Saved with the order as proof.
export type Receipt = {
  dishes: { dishId: string; name: string; checks: Check[] }[];
  order: Check[];
};
