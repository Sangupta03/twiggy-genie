import { beforeEach, expect, test, vi } from "vitest";
import { addToCart } from "../../../../services/cart";
import { findUserIdByToken } from "../../../../services/mcp-token";
import { getProfile } from "../../../../services/profile";
import { resetDb } from "../../../../services/test-db";
import { POST } from "./route";

vi.mock("../../../../db/client", () => import("../../../../services/test-db"));

beforeEach(resetDb);

const good = { diet: "veg", allergens: ["Groundnuts"], city: "Pune", budget: 500 };

const send = (body: unknown) =>
  POST(new Request("http://localhost/api/eval/token", { method: "POST", body: JSON.stringify(body) }));

async function createUser(body: unknown = good) {
  const { token } = await (await send(body)).json();
  const userId = await findUserIdByToken(token);
  if (!userId) throw new Error("the token does not work");
  return userId;
}

test("returns a working token for a user with that profile", async () => {
  expect(await getProfile(await createUser())).toMatchObject({
    diet: "veg", allergens: ["peanut"], city: "Pune", budget: 500, address: "Test address, Pune",
  });
});

test("the budget may be left out", async () => {
  const profile = await getProfile(await createUser({ ...good, budget: undefined }));
  expect(profile?.budget).toBeNull();
});

test("makes a fresh user every time", async () => {
  expect(await createUser()).not.toBe(await createUser());
});

test("the safety rules apply to test users too", async () => {
  await expect(addToCart(await createUser(), "PEANUT", 1)).rejects.toMatchObject({ code: "BLOCKED" });
});

test.each([
  ["an unknown diet", { ...good, diet: "keto" }],
  ["a missing allergen list", { ...good, allergens: undefined }],
  ["an unknown city", { ...good, city: "Paris" }],
  ["nothing", null],
])("refuses %s", async (_name, body) => {
  const response = await send(body);
  expect(response.status).toBe(400);
  expect((await response.json()).error.code).toBe("INVALID_INPUT");
});
