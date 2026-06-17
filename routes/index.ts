import { defineHandler } from "void";
import { db } from "void/db";
import { probes } from "@schema";

// Querying `db` pulls node-postgres (pg, CommonJS) into the runtime path.
export const GET = defineHandler(async (c) => {
  const rows = await db.select().from(probes).limit(1);
  return c.json({ ok: true, count: rows.length });
});
