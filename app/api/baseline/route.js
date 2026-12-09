import { NextResponse } from 'next/server';
import { sql, getRole, getScRole } from '../../../lib/db';
import { ensureBaseline } from '../../../lib/baseline';

// Baseline list for the audit sheet. Anyone logged in can read it; canEdit
// tells the page whether to offer stock-level editing (Supply Chain only).
export async function GET() {
  const role = await getRole();
  if (!role) {
    return NextResponse.json({ error: 'Not logged in.' }, { status: 401 });
  }

  await ensureBaseline();

  const rows = await sql`
    SELECT id, section, name, inv_code, stock_level
    FROM baseline_items
    ORDER BY sort, id;
  `;

  const items = rows.map((r) => ({
    id: r.id,
    section: r.section,
    name: r.name,
    invCode: r.inv_code,
    stockLevel: r.stock_level,
  }));

  const canEdit = Boolean(await getScRole());
  return NextResponse.json({ items, canEdit });
}

// Supply Chain only: change the expected stock level of one baseline item.
// Stock levels are free text so entries like "1 BOX" or "BAG" still work.
export async function PATCH(req) {
  const role = await getScRole();
  if (!role) {
    return NextResponse.json({ error: 'Supply Chain login required.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  const stockLevel = String(body.stockLevel ?? '').trim().slice(0, 20);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Missing item id.' }, { status: 400 });
  }

  await ensureBaseline();
  const rows = await sql`
    UPDATE baseline_items SET stock_level = ${stockLevel} WHERE id = ${id} RETURNING id;
  `;
  if (rows.length === 0) {
    return NextResponse.json({ error: 'Item not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, stockLevel });
}
