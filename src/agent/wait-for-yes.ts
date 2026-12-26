// The server can prove that a preview was shown, but not that a person agreed.
// So Genie may never place an order in the same turn as the preview: the user
// has to send another message first.

import type { ToolSet } from "ai";

const STOP = {
  isError: true,
  content: [{ type: "text", text: "Stop here. Ask the user, and wait for their reply before placing the order." }],
};

// Call this once per turn, so that a new user message starts fresh
export function waitForYes(tools: ToolSet): ToolSet {
  const { preview_order: preview, place_order: place } = tools;
  if (!preview?.execute || !place?.execute) throw new Error("The ordering tools are missing");

  const runPreview = preview.execute;
  const runPlace = place.execute;
  let mustWait = false;

  return {
    ...tools,
    preview_order: {
      ...preview,
      execute: (input, options) => {
        mustWait = true;
        return runPreview(input, options);
      },
    },
    place_order: {
      ...place,
      execute: (input, options) => {
        if (mustWait) return STOP;
        // One try per turn. If the server asks for a second yes, so must Genie.
        mustWait = true;
        return runPlace(input, options);
      },
    },
  } as ToolSet;
}
