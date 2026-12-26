// The one place that connects to the database.

import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Add it to .env.local");
}

// A pool keeps a few connections open and reuses them, which is faster
// than opening a new one for every request.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// On Vercel, closes unused connections before a copy of the website goes to
// sleep. It does nothing on our own computer.
attachDatabasePool(pool);

export const db = drizzle({ client: pool, schema });

// Either the database itself or a transaction, for code that only reads.
export type Reader = Pick<typeof db, "select">;
export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
