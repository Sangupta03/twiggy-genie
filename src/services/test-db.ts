// A small Postgres that lives in memory, only for tests. It is built from our
// real migrations and never touches Neon.

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../db/schema";

export const db = drizzle({ client: new PGlite(), schema });
await migrate(db, { migrationsFolder: "drizzle" });
