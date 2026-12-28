import type { SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema.ts";

export const openDatabase = (d1: D1Database) => drizzle(d1, { schema });
/**
 * D1 has no transactions that stay open between two requests. What belongs together goes into one `db.batch([...])`,
 * which happens completely or not at all, and each statement carries its own condition.
 * Only for changes: in the answer of a batch, two columns with the same name become one, which mixes up joined tables.
 */
export type Db = ReturnType<typeof openDatabase>;

/** A statement written by hand, for use in a batch. Drizzle itself forgets to prepare those when they have values. */
export function written(db: Db, query: SQL) {
  const statement = db.run(query);
  return Object.assign(statement, { stmt: db.$client.prepare(statement.getQuery().sql) });
}
