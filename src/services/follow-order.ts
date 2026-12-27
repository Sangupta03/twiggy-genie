// Follows one order and reports only the news. The web address that pushes
// order tracking to the browser is built on this.

import { trackOrder } from "./orders";

type Tracked = Awaited<ReturnType<typeof trackOrder>>;

type Options = {
  every: number; // milliseconds between looks
  stopAfter: number; // milliseconds
  signal: AbortSignal; // ends when the visitor leaves
};

// "async function*" can hand over many answers, one at a time.
export async function* followOrder(userId: string, orderId: string, options: Options): AsyncGenerator<Tracked> {
  const end = performance.now() + options.stopAfter;
  let lastNews = "";

  while (!options.signal.aborted && performance.now() < end) {
    const order = await trackOrder(userId, orderId); // always this user's own order
    const news = `${order.state} ${order.minutesLeft}`;
    if (news !== lastNews) {
      lastNews = news;
      yield order;
    }
    if (order.state === "DELIVERED" || order.state === "CANCELLED") return; // nothing more will change
    await new Promise((done) => setTimeout(done, options.every));
  }
}
