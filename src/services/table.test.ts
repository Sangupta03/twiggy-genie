import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { restaurants, tableGuests } from "../db/schema";
import { addTableItem, createTable, findGuestId, joinTable, removeTableItem, viewTable } from "./table";
import { db, resetDb } from "./test-db";

vi.mock("../db/client", () => import("./test-db"));

let tableId: string;
let asha: string; // the host: veg, avoids peanuts

beforeEach(async () => {
  await resetDb();
  tableId = await createTable("asha", "R1");
  asha = (await findGuestId(tableId, "asha", null))!;
});

const fails = (code: string) => expect.objectContaining({ code });
const add = (guestId: string, dishId: string, shared = false) =>
  addTableItem(tableId, guestId, { dishId, shared, quantity: 1 });

async function join(name: string, allergens: string[] = []) {
  const secret = await joinTable(tableId, { name, diet: "veg", allergens });
  return { secret, id: (await findGuestId(tableId, null, secret))! };
}

describe("the link and the wristband", () => {
  test("every table gets a different, long id", async () => {
    const other = await createTable("asha", "R1");
    expect(other).not.toBe(tableId);
    expect(other).toHaveLength(24);
  });

  test("a friend is known by their secret, and only its hash is saved", async () => {
    const { secret, id } = await join("Kabir");
    const [row] = await db.select().from(tableGuests).where(eq(tableGuests.id, id));
    expect(row.name).toBe("Kabir");
    expect(row.secretHash).not.toContain(secret);
  });

  test("a wrong secret, or another table's secret, is nobody", async () => {
    const { secret } = await join("Kabir");
    const other = await createTable("ravi", "R1");
    expect(await findGuestId(tableId, null, "wrong")).toBeNull();
    expect(await findGuestId(other, null, secret)).toBeNull();
    expect(await findGuestId(tableId, "ravi", null)).toBeNull();
  });

  test("a table has room for 12", async () => {
    for (let i = 0; i < 11; i++) await join(`Friend ${i}`);
    await expect(join("One too many")).rejects.toEqual(fails("TABLE_FULL"));
  });
});

describe("dishes at the table", () => {
  test("a friend may have peanuts alone, but not share them with Asha", async () => {
    const kabir = await join("Kabir");
    await add(kabir.id, "PEANUT");
    await expect(add(kabir.id, "PEANUT", true)).rejects.toEqual(fails("BLOCKED"));

    const [item] = (await viewTable(db, tableId)).items;
    expect(item.warnings).toEqual(["Lists peanuts, which asha avoids. Keep it apart"]);
  });

  test("a friend who joins late turns a shared dish unsafe", async () => {
    const kabir = await join("Kabir");
    const other = await createTable("ravi", "R1");
    expect(other).toBeTruthy();
    await add(kabir.id, "SAFE", true);
    expect((await viewTable(db, tableId)).status).toBe("allowed");

    await join("Tara", ["fish"]); // we cannot check fish, so every dish is blocked for Tara
    expect((await viewTable(db, tableId)).status).toBe("blocked");
  });

  test("dishes from another restaurant are refused", async () => {
    await expect(add(asha, "OTHER")).rejects.toEqual(fails("DISH_NOT_FOUND"));
  });

  test("a closed restaurant blocks new dishes", async () => {
    await db.update(restaurants).set({ isOpen: false }).where(eq(restaurants.id, "R1"));
    await expect(add(asha, "SAFE")).rejects.toEqual(fails("BLOCKED"));
  });

  test("you can remove your own dish, the host can remove any, others cannot", async () => {
    const kabir = await join("Kabir");
    const tara = await join("Tara");
    await add(kabir.id, "SAFE");
    const [item] = (await viewTable(db, tableId)).items;

    await expect(removeTableItem(tableId, tara.id, item.id)).rejects.toEqual(fails("NOT_ALLOWED"));
    await removeTableItem(tableId, asha, item.id);
    expect((await viewTable(db, tableId)).items).toEqual([]);
  });

  test("the menu shows who can eat each dish", async () => {
    const kabir = await join("Kabir");
    const { menu } = await viewTable(db, tableId);
    expect(menu.find((dish) => dish.id === "PEANUT")?.canEat).toEqual([kabir.id]);
    expect(menu.find((dish) => dish.id === "SAFE")?.canEat).toEqual([asha, kabir.id]);
  });
});
