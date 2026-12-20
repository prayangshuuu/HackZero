import "server-only";
import { withSchema } from "../database";

const aiDatabase = withSchema([
  "CREATE TABLE IF NOT EXISTS ai_daily_usage (day TEXT PRIMARY KEY, requests INTEGER NOT NULL)",
]);

export async function claimProviderRequest() {
  const db = await aiDatabase();
  const day = new Date().toISOString().slice(0, 10);
  const result = await db.execute({
    sql: `INSERT INTO ai_daily_usage (day, requests) VALUES (?, 1)
          ON CONFLICT (day) DO UPDATE SET requests = requests + 1 WHERE requests < 25`,
    args: [day],
  });
  return result.rowsAffected === 1;
}
