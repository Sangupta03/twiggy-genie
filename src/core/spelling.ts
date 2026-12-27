// Fixes small spelling mistakes in a search: "panner biriyani" becomes
// "paneer biryani". It only changes what we look for. Every dish found still
// goes through all the safety checks.

export function correctSpelling(text: string, knownNames: string[]): string {
  const vocabulary = [...new Set(knownNames.flatMap(toWords))];
  return toWords(text).map((word) => correctWord(word, vocabulary)).join(" ");
}

function correctWord(word: string, vocabulary: string[]): string {
  const single = word.replace(/s$/, "");
  if (vocabulary.some((known) => known.includes(single))) return word; // already fine

  let best = word;
  let fewest = mistakesAllowed(word) + 1;
  for (const known of vocabulary) {
    // Nearly the right letters, or exactly the same sound. "Nearly the same
    // sound" would be too much: it turns "teekha" (spicy) into "tikka".
    const mistakes = soundOf(word) === soundOf(known) ? 0 : countMistakes(word, known);
    if (mistakes < fewest) {
      best = known;
      fewest = mistakes;
    }
  }
  return best;
}

// In a short word, one wrong letter can already be another word.
function mistakesAllowed(word: string): number {
  if (word.length <= 3) return 0;
  return word.length <= 6 ? 1 : 2;
}

// Hindi words have many English spellings: "jamoon" and "jamun" sound the same.
function soundOf(word: string): string {
  return word
    .replace(/oo/g, "u")
    .replace(/ee/g, "i")
    .replace(/ie$|y$/g, "i")
    .replace(/(.)\1/g, "$1"); // a doubled letter sounds like one
}

function toWords(text: string): string[] {
  return text.toLowerCase().match(/\p{L}+/gu) ?? [];
}

// How many letters must be added, removed, changed or swapped to turn one word
// into the other? Known as the Damerau-Levenshtein distance.
export function countMistakes(a: string, b: string): number {
  // table[i][j] is the answer for the first i letters of a and j letters of b.
  const table = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const changed = a[i - 1] === b[j - 1] ? 0 : 1;
      table[i][j] = Math.min(table[i - 1][j] + 1, table[i][j - 1] + 1, table[i - 1][j - 1] + changed);
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      if (swapped) table[i][j] = Math.min(table[i][j], table[i - 2][j - 2] + 1);
    }
  }
  return table[a.length][b.length];
}
