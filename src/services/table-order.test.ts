import { beforeEach, expect, test, vi } from "vitest";
import { listOrders, trackOrder } from "./orders";
import { addTableItem, createTable, findGuestId, joinTable, viewTable } from "./table";
import { placeTableOrder, previewTable } from "./table-order";
import { db, resetDb } from "./test-db";

vi.mock("../db/client", () => import("./test-db"));

let tableId: string;
let asha: string; // the host
let kabir: string; // a friend without an account

const add = (guestId: string, dishId: string, shared = false, quantity = 1) =>
  addTableItem(tableId, guestId, { dishId, shared, quantity });
const fails = (code: string) => expect.objectContaining({ code });

async function join(name: string, allergens: string[] = []) {
  const secret = await joinTable(tableId, { name, diet: "veg", allergens });
  return (await findGuestId(tableId, null, secret))!;
}

beforeEach(async () => {
  await resetDb();
  tableId = await createTable("asha", "R1");
  asha = (await findGuestId(tableId, "asha", null))!;
  kabir = await join("Kabir");
});

test("the host orders for everyone, and the table closes", async () => {
  await add(asha, "SAFE");
  await add(kabir, "SAFE"); // the same dish: must become one line of two
  await add(kabir, "PEANUT"); // only for Kabir

  const { confirmationId, cart } = await previewTable("asha", tableId);
  expect(cart.items.map(({ dishId, quantity }) => [dishId, quantity])).toEqual(
    expect.arrayContaining([["SAFE", 2], ["PEANUT", 1]]),
  );
  const result = await placeTableOrder("asha", tableId, confirmationId);
  expect(result).toMatchObject({ status: "placed", total: 300 });

  const [order] = await listOrders("asha");
  const { receipt } = await trackOrder("asha", order.orderId);
  expect(JSON.stringify(receipt)).toContain("Kabir: Marked veg");

  expect((await viewTable(db, tableId)).closed).toBe(true);
  await expect(add(kabir, "SAFE")).rejects.toEqual(fails("TABLE_CLOSED"));
  await expect(join("Too late")).rejects.toEqual(fails("TABLE_CLOSED"));
});

test("only the host can order", async () => {
  await add(asha, "SAFE");
  await expect(previewTable("ravi", tableId)).rejects.toEqual(fails("NOT_ALLOWED"));
  const { confirmationId } = await previewTable("asha", tableId);
  await expect(placeTableOrder("ravi", tableId, confirmationId)).rejects.toEqual(fails("NOT_ALLOWED"));
});

test("a friend who joins after the preview cancels the confirmation", async () => {
  await add(asha, "SAFE", true);
  const { confirmationId } = await previewTable("asha", tableId);
  await join("Tara");
  await expect(placeTableOrder("asha", tableId, confirmationId)).rejects.toEqual(fails("CONFIRMATION_INVALID"));
});

test("an unsafe shared dish stops the whole order", async () => {
  await add(asha, "SAFE", true);
  await join("Tara", ["fish"]);
  await expect(previewTable("asha", tableId)).rejects.toEqual(fails("BLOCKED"));
});

test("the id works once, even when two requests arrive together", async () => {
  await add(asha, "SAFE");
  const { confirmationId } = await previewTable("asha", tableId);
  const place = () => placeTableOrder("asha", tableId, confirmationId);
  const results = await Promise.allSettled([place(), place()]);
  expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(await listOrders("asha")).toHaveLength(1);
});

test("a table above 2000 needs the second yes", async () => {
  await add(asha, "COSTLY", true, 3);
  const { confirmationId } = await previewTable("asha", tableId);
  expect((await placeTableOrder("asha", tableId, confirmationId, true)).status).toBe("needs_reconfirmation");
  expect((await placeTableOrder("asha", tableId, confirmationId, true)).status).toBe("placed");
});
