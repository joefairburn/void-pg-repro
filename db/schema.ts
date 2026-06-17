import { bigint, pgTable, text } from "void/schema-pg";

export const probes = pgTable("probes", {
  id: text("id").primaryKey(),
  createdAt: bigint("created_at", { mode: "number" }).notNull(),
});
