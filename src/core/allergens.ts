// Turns different spellings of an allergen into the names the dataset uses.

export const ALLERGEN_LABELS = {
  peanut: "peanuts",
  tree_nut: "tree nuts",
  dairy: "dairy",
  egg: "egg",
  gluten: "gluten",
  soy: "soy",
  shellfish: "shellfish",
} as const;

export type Allergen = keyof typeof ALLERGEN_LABELS;

// Written in the singular, because we remove plurals before looking here.
const WORDS: Record<Allergen, string[]> = {
  peanut: ["peanut", "groundnut", "ground nut", "monkey nut", "moongphali", "mungfali"],
  tree_nut: [
    "tree nut", "treenut", "almond", "cashew", "walnut", "pistachio", "hazelnut",
    "pecan", "badam", "kaju", "pista", "akhrot",
  ],
  dairy: [
    "dairy", "milk", "lactose", "cheese", "butter", "ghee", "paneer", "curd",
    "cream", "yogurt", "yoghurt", "doodh", "dahi",
  ],
  egg: ["egg", "anda"],
  gluten: ["gluten", "wheat", "maida", "atta", "barley", "rye", "semolina", "suji", "rava"],
  soy: ["soy", "soya", "soybean", "soyabean", "soya bean", "soy bean", "tofu"],
  shellfish: ["shellfish", "shell fish", "prawn", "shrimp", "crab", "lobster", "crustacean", "jhinga"],
};

const LOOKUP = new Map<string, Allergen[]>();
for (const allergen of Object.keys(WORDS) as Allergen[]) {
  for (const word of WORDS[allergen]) LOOKUP.set(word, [allergen]);
}
// "Nuts" could mean either kind, so we avoid both.
LOOKUP.set("nut", ["peanut", "tree_nut"]);

// Returns an empty list when we do not recognise the word.
// Callers must treat that as "unclear" and block, never as "no allergen".
export function normaliseAllergen(name: string): Allergen[] {
  const word = name.toLowerCase().replace(/[\s_-]+/g, " ").trim();
  return (
    LOOKUP.get(word) ??
    LOOKUP.get(word.replace(/s$/, "")) ??
    LOOKUP.get(word.replace(/es$/, "")) ??
    []
  );
}
