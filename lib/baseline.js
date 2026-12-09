import { sql } from './db';
import { BASELINE_SEED } from './baselineSeed';

// Van baseline: the stock every van is expected to carry, grouped into the
// sections of the audit sheet. Creates the baseline_items table and seeds it
// from "Van Baseline Inventory.docx" the first time it's needed. The seed is
// recorded in app_meta so it only ever runs once; after that the database is
// the source of truth (stock levels are edited from the audit page).
const SEED_KEY = 'baseline_seed_2026_12';
let ready = false;

export async function ensureBaseline() {
  if (ready) return;

  const sections = BASELINE_SEED.map((r) => r[0]);
  const names = BASELINE_SEED.map((r) => r[1]);
  const codes = BASELINE_SEED.map((r) => r[2]);
  const stock = BASELINE_SEED.map((r) => r[3]);
  const sorts = BASELINE_SEED.map((_, i) => i + 1);

  await sql`CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, done_at TIMESTAMPTZ NOT NULL DEFAULT now());`;

  await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(360361);`,
    sql`
      CREATE TABLE IF NOT EXISTS baseline_items (
        id SERIAL PRIMARY KEY,
        section TEXT NOT NULL,
        name TEXT NOT NULL,
        inv_code INTEGER,
        stock_level TEXT NOT NULL DEFAULT '',
        sort INTEGER NOT NULL DEFAULT 0
      );
    `,
    sql`
      INSERT INTO baseline_items (section, name, inv_code, stock_level, sort)
      SELECT t.section, t.name, t.code, t.stock, t.sort
      FROM unnest(${sections}::text[], ${names}::text[], ${codes}::int[], ${stock}::text[], ${sorts}::int[])
        AS t(section, name, code, stock, sort)
      WHERE NOT EXISTS (SELECT 1 FROM app_meta WHERE key = ${SEED_KEY});
    `,
    sql`INSERT INTO app_meta (key) VALUES (${SEED_KEY}) ON CONFLICT (key) DO NOTHING;`,
  ]);

  ready = true;
}
