import { Fragment } from 'react';
import { BASELINE_SECTIONS } from '../../lib/baselineSeed';

// Leading whole number of a stock level ("4" -> 4, "1 BOX" -> 1, "BAG" -> null).
export function stockNumber(level) {
  const m = String(level ?? '').trim().match(/^\d+/);
  return m ? Number(m[0]) : null;
}

// Adjustment needed to bring the van back to its stock level: + means add to
// the van, - means take out. null when there's no count yet or the stock level
// isn't a number.
export function adjustmentFor(stockLevel, count) {
  const stock = stockNumber(stockLevel);
  if (stock === null || count === '' || count === undefined || count === null) return null;
  const n = Number(count);
  if (!Number.isFinite(n)) return null;
  return stock - n;
}

export function formatAdjustment(adj) {
  if (adj === null) return '';
  if (adj > 0) return `+${adj}`;
  if (adj < 0) return `−${Math.abs(adj)}`;
  return '0';
}

// Van audit sheet: the van's expected stock (baseline), the count, and the
// adjustment. Sections flow through two tight columns. Always on white.
// - activeSections: Set of section keys to include
// - counts / onCountChange: on-screen count entry (omit for a blank sheet)
// - editStock / onStockChange: Supply Chain stock-level editing
export function AuditSheet({
  van,
  items,
  activeSections,
  today,
  pageBreakAfter,
  counts = {},
  onCountChange,
  editStock,
  onStockChange,
}) {
  const sections = BASELINE_SECTIONS.filter((s) => activeSections.has(s.key))
    .map((s) => ({ ...s, items: items.filter((it) => it.section === s.key) }))
    .filter((s) => s.items.length > 0);

  return (
    <div
      className={`bg-white text-black rounded-[18px] p-5 sm:p-8 print:rounded-none print-sheet ${
        pageBreakAfter ? 'print:break-after-page' : ''
      }`}
    >
      <div
        className="flex items-center justify-between rounded-[10px] px-4 py-2.5 mb-3 print:py-2 print:mb-2"
        style={{ background: '#0A0A0B', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/pos360-logo.png" alt="POS360" className="h-8 w-auto" />
        <div className="text-right leading-none">
          <p className="text-[13px] font-extrabold tracking-[0.14em] uppercase text-white">Van Audit Sheet</p>
          <p className="text-[8px] font-semibold tracking-[0.3em] uppercase mt-1" style={{ color: '#EF4023' }}>
            Supply Chain Ops
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-x-4 gap-y-2 mb-3 print:mb-2 text-sm">
        <Field label="Van">
          <p className="font-bold">{van ? van.code : '-'}</p>
        </Field>
        <Field label="Location">
          <p className="font-bold">{van ? van.locationName : '-'}</p>
        </Field>
        <Field label="Technician (print name)">
          <div className="border-b border-black/40 h-6" />
        </Field>
        <Field label="Date completed">
          <div className="border-b border-black/40 h-6" />
        </Field>
      </div>

      <p className="text-[9px] text-black/50 mb-2 print:mb-1">
        <b>Stock</b> = what the van should carry · <b>Count</b> = what&apos;s in the van · <b>Adj</b> = Stock &minus;
        Count (+ add to van, &minus; take out)
      </p>

      {sections.length === 0 ? (
        <p className="text-center text-black/40 text-sm py-10">No sections selected.</p>
      ) : (
        <div className="columns-1 sm:columns-2 print:columns-2 gap-x-5">
          {sections.map((s, i) => (
            <Section
              key={s.key}
              section={s}
              isFirst={i === 0}
              counts={counts}
              onCountChange={onCountChange}
              editStock={editStock}
              onStockChange={onStockChange}
            />
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-8 mt-5 pt-3 print:mt-3 print:pt-2 border-t border-black/15 break-inside-avoid">
        <Field label="Technician signature">
          <div className="border-b border-black/40 h-7" />
        </Field>
        <Field label="Notes / discrepancies">
          <div className="border-b border-black/40 h-7" />
        </Field>
      </div>

      <p className="text-[9px] text-black/40 mt-2 text-right">Printed {today}</p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-black/50 mb-0.5">{label}</p>
      {children}
    </div>
  );
}

// Columns: item | code (only if the section has codes) | stock | count | adj.
function Section({ section, isFirst, counts, onCountChange, editStock, onStockChange }) {
  const hasCodes = section.items.some((it) => it.invCode);
  const cols = hasCodes ? 'minmax(0,1fr) 2.1rem 2.1rem 2.3rem 2.1rem' : 'minmax(0,1fr) 2.1rem 2.3rem 2.1rem';
  const grid = { display: 'grid', gridTemplateColumns: cols, columnGap: '4px', alignItems: 'center' };
  const [first, ...rest] = section.items;

  const row = (it) => (
    <Row
      key={it.id}
      it={it}
      grid={grid}
      hasCodes={hasCodes}
      count={counts[it.id] ?? ''}
      onCountChange={onCountChange}
      editStock={editStock}
      onStockChange={onStockChange}
    />
  );

  // Heading + column labels + first row stay together so a heading never
  // ends a column on its own.
  return (
    <Fragment>
      <div className={`break-inside-avoid ${isFirst ? '' : 'pt-2.5 print:pt-1.5'}`}>
        <div className="flex items-baseline justify-between border-b-2 border-black pb-0.5">
          <span className="text-[10.5px] font-extrabold uppercase tracking-[0.1em]">{section.label}</span>
          <span className="text-[9px] text-black/40">{section.items.length}</span>
        </div>
        <div style={grid} className="text-[8.5px] font-semibold uppercase tracking-wide text-black/50 py-0.5 print:py-0">
          <span>Item</span>
          {hasCodes && <span className="text-right">Code</span>}
          <span className="text-center">Stock</span>
          <span className="text-center">Count</span>
          <span className="text-center">Adj</span>
        </div>
        {row(first)}
      </div>
      {rest.map(row)}
    </Fragment>
  );
}

function Row({ it, grid, hasCodes, count, onCountChange, editStock, onStockChange }) {
  const adj = adjustmentFor(it.stockLevel, count);
  const adjColor = adj > 0 ? '#B42318' : adj < 0 ? '#1D4ED8' : '#000';
  const box = 'h-[17px] w-full border border-black/35 rounded-[3px] text-center text-[10.5px] leading-[15px] tabular-nums print:h-[13px] print:leading-[11px] print:text-[9px]';

  return (
    <div style={grid} className="border-b border-black/10 py-[1.5px] print:py-0 break-inside-avoid">
      <span className="text-[10.5px] print:text-[9px] print:leading-[1.15] leading-tight">{it.name}</span>
      {hasCodes && (
        <span className="text-right text-[9.5px] print:text-[8.5px] text-black/50 tabular-nums">
          {it.invCode ? `#${it.invCode}` : ''}
        </span>
      )}
      {editStock ? (
        <input
          defaultValue={it.stockLevel}
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (v !== it.stockLevel) onStockChange(it, v);
          }}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          aria-label={`Stock level for ${it.name}`}
          className={`${box} bg-amber-50 !border-amber-500 font-bold outline-none focus:ring-2 focus:ring-[#EF4023]`}
        />
      ) : (
        <span className="text-center text-[10.5px] print:text-[9.5px] font-bold tabular-nums leading-tight">
          {it.stockLevel}
        </span>
      )}
      {onCountChange ? (
        <input
          type="text"
          inputMode="numeric"
          value={count}
          onChange={(e) => onCountChange(it.id, e.target.value.replace(/[^\d]/g, '').slice(0, 5))}
          aria-label={`Count for ${it.name}`}
          className={`${box} bg-white outline-none focus:ring-2 focus:ring-[#EF4023] print:focus:ring-0`}
        />
      ) : (
        <div className={box} />
      )}
      <div className={`${box} font-bold`} style={{ color: adjColor, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
        {formatAdjustment(adj)}
      </div>
    </div>
  );
}
