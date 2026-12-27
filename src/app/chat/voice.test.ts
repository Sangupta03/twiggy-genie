import { expect, test } from "vitest";
import { toSpeech } from "./voice";

test.each([
  ["Total: ₹272", "Total: 272 rupees"],
  ["कुल ₹272", "कुल 272 रुपये"],
  ["Rs. 184 (24 mins)", "184 rupees (24 minutes)"],
  ["Here you go:\n- **Dosa** x 2\n- Idli\n\nShall I order?", "Here you go: Dosa x 2. Idli. Shall I order?"],
  ["Order placed! Order ID: 8ce69bf4-1b77-4098-b98e-6fe1f8485a56. Enjoy!", "Order placed!  Enjoy!"],
])("reads %j aloud nicely", (written, spoken) => {
  expect(toSpeech(written)).toBe(spoken);
});
