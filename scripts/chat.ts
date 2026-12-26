// Chat with Genie in the terminal, as a new test customer.
// npm run chat -- <diet> <allergens or none> <city> <budget>
// Example: npm run chat -- veg peanut Bengaluru 500

import { createInterface } from "node:readline/promises";
import type { ModelMessage } from "ai";
import { createGenie } from "../src/agent/genie";
import { pool } from "../src/db/client";
import { createEvalUser, evalSchema } from "../src/services/eval-user";
import { findUserIdByToken } from "../src/services/mcp-token";
import { requireProfile } from "../src/services/profile";

const [diet = "veg", allergens = "peanut", city = "Bengaluru", budget] = process.argv.slice(2);

async function main() {
  const token = await createEvalUser(
    evalSchema.parse({
      diet,
      allergens: allergens === "none" ? [] : allergens.split(","),
      city,
      budget: budget ? Number(budget) : null,
    }),
  );
  const profile = await requireProfile((await findUserIdByToken(token))!);
  console.log(`You are a new customer in ${city}: ${diet}, avoiding ${allergens}. Type "bye" to stop.\n`);

  const messages: ModelMessage[] = [];
  const input = createInterface({ input: process.stdin, output: process.stdout, prompt: "You: " });
  input.prompt();

  for await (const line of input) {
    if (line.trim() === "bye") break;
    if (line.trim()) {
      messages.push({ role: "user", content: line });
      const genie = await createGenie(profile);
      const result = await genie.stream({ messages });

      for await (const part of result.stream) {
        if (part.type === "tool-call") console.log(`  [${part.toolName} ${JSON.stringify(part.input)}]`);
        if (part.type === "text-delta") process.stdout.write(part.text);
        if (part.type === "error") console.error("\nGenie had a problem:", part.error);
      }
      messages.push(...(await result.responseMessages));
      console.log("\n");
    }
    input.prompt();
  }
  input.close();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
