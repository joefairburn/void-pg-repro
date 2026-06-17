import { defineEnv, string } from "void/env";

export default defineEnv({
  DATABASE_URL: string(),
});
