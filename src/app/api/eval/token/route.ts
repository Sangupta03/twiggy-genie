// For the automated tests: creates a customer and returns their MCP token.

import { createEvalUser, evalSchema } from "../../../../services/eval-user";
import { readBody, respond } from "../../respond";

export function POST(request: Request) {
  return respond(async () => ({ token: await createEvalUser(await readBody(request, evalSchema)) }));
}
