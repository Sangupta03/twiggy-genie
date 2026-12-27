// The 8 tools. Each one only passes the request to a service, which holds the
// safety rules. So the rules are the same here as on the website.

import type { McpServer } from "@modelcontextprotocol/server";
import { addToCart, setQuantity, viewCart } from "../../services/cart";
import { getMenu, searchRestaurants } from "../../services/catalog";
import { cancelOrder, placeOrder, trackOrder } from "../../services/orders";
import { previewOrder } from "../../services/preview";
import { runTool } from "./run-tool";
import { inputs, outputs } from "./schemas";

const readOnly = { readOnlyHint: true, openWorldHint: false };
const changesCart = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const important = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

export function registerTools(server: McpServer) {
  server.registerTool(
    "search_restaurants",
    {
      title: "Search restaurants",
      description:
        "Find dishes in open restaurants in the user's city. Every dish returned already passed the user's diet and allergen checks. 'blocked' says why other matches were left out.",
      inputSchema: inputs.search,
      outputSchema: outputs.search,
      annotations: readOnly,
    },
    (args, ctx) =>
      runTool(ctx, outputs.search, async (userId) => {
        const result = await searchRestaurants(userId, {
          text: args.query,
          cuisine: args.cuisine,
          vegOnly: args.veg_only,
          maxPrice: args.max_price,
          maxEtaMinutes: args.max_eta_minutes,
          minSpice: args.min_spice,
          maxSpice: args.max_spice,
          minRating: args.min_rating,
        });
        const blocked = Object.entries(result.blocked).map(([reason, count]) => ({ reason, count }));
        return { ...result, blocked };
      }),
  );

  server.registerTool(
    "get_menu",
    {
      title: "Get menu",
      description: "Show a restaurant's full menu. 'allowed' says whether this user may order each dish.",
      inputSchema: inputs.menu,
      outputSchema: outputs.menu,
      annotations: readOnly,
    },
    (args, ctx) => runTool(ctx, outputs.menu, (userId) => getMenu(userId, args.restaurant_id)),
  );

  server.registerTool(
    "add_to_cart",
    {
      title: "Add to cart",
      description:
        "Add a dish, or change its quantity with mode 'set'. To swap a dish, set the old one to 0 and add the new one. Unsafe dishes are refused with a reason. A cart holds one restaurant. Any change cancels the last preview.",
      inputSchema: inputs.add,
      outputSchema: outputs.cart,
      annotations: changesCart,
    },
    (args, ctx) =>
      runTool(ctx, outputs.cart, async (userId) => {
        const change = args.mode === "set" ? setQuantity : addToCart;
        return { cart: await change(userId, args.dish_id, args.quantity) };
      }),
  );

  server.registerTool(
    "view_cart",
    {
      title: "View cart",
      description: "Show the cart with its total, delivery time and safety checks.",
      inputSchema: inputs.none,
      outputSchema: outputs.cart,
      annotations: readOnly,
    },
    (_args, ctx) => runTool(ctx, outputs.cart, async (userId) => ({ cart: await viewCart(userId) })),
  );

  server.registerTool(
    "preview_order",
    {
      title: "Preview order",
      description:
        "Check the whole order and get a confirmation_id. Show the user the dishes, total, address and delivery time, then wait for a yes before calling place_order.",
      inputSchema: inputs.none,
      outputSchema: outputs.preview,
      annotations: changesCart,
    },
    (_args, ctx) => runTool(ctx, outputs.preview, previewOrder),
  );

  server.registerTool(
    "place_order",
    {
      title: "Place order",
      description:
        "Place the previewed order after the user said yes. If the status is needs_reconfirmation, nothing was placed: tell the user the reasons, and call again with second_confirmation only if they say yes again.",
      inputSchema: inputs.place,
      outputSchema: outputs.place,
      annotations: important,
    },
    (args, ctx) =>
      runTool(ctx, outputs.place, (userId) =>
        placeOrder(userId, args.confirmation_id, args.second_confirmation),
      ),
  );

  server.registerTool(
    "track_order",
    {
      title: "Track order",
      description: "Show where an order is, the minutes left and its safety receipt.",
      inputSchema: inputs.order,
      outputSchema: outputs.track,
      annotations: readOnly,
    },
    (args, ctx) => runTool(ctx, outputs.track, (userId) => trackOrder(userId, args.order_id)),
  );

  server.registerTool(
    "cancel_order",
    {
      title: "Cancel order",
      description: "Cancel an order. Only possible before the kitchen starts cooking.",
      inputSchema: inputs.order,
      outputSchema: outputs.cancel,
      annotations: important,
    },
    (args, ctx) => runTool(ctx, outputs.cancel, (userId) => cancelOrder(userId, args.order_id)),
  );
}
