'use client';

import { useEffect, useMemo, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuditSheet, adjustmentFor } from './AuditSheet';
import {
  AuditFrame,
  AuditMessage,
  SectionToggles,
  auditBackHref,
  todayLong,
  useActiveSections,
} from './AuditFrame';
import { BASELINE_SECTIONS } from '../../lib/baselineSeed';

const SECTION_KEYS = BASELINE_SECTIONS.map((s) => s.key);

export default function AuditPageWrapper() {
  return (
    <Suspense fallback={null}>
      <AuditPage />
    </Suspense>
  );
}

function AuditPage() {
  const searchParams = useSearchParams();
  const vanId = searchParams.get('van');
  const from = auditBackHref(searchParams);
  const countsKey = `vim:auditCounts:${vanId}`;

  const [van, setVan] = useState(null);
  const [items, setItems] = useState([]);
  const [canEdit, setCanEdit] = useState(false);
  const [editStock, setEditStock] = useState(false);
  const [counts, setCounts] = useState({});
  const [active, setActive] = useActiveSections(SECTION_KEYS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!vanId) {
      setError('No van specified.');
      setLoading(false);
      return;
    }

    async function load() {
      setLoading(true);
      setError('');
      const [vansRes, baseRes] = await Promise.all([fetch('/api/vans'), fetch('/api/baseline')]);
      const vansData = await vansRes.json().catch(() => ({}));
      const baseData = await baseRes.json().catch(() => ({}));
      if (!vansRes.ok || !baseRes.ok) {
        setError('Could not load the audit sheet.');
        setLoading(false);
        return;
      }
      setVan((vansData.vans || []).find((v) => String(v.id) === String(vanId)) || null);
      setItems(baseData.items || []);
      setCanEdit(Boolean(baseData.canEdit));
      try {
        setCounts(JSON.parse(localStorage.getItem(countsKey) || '{}') || {});
      } catch {}
      setLoading(false);
    }

    load();
  }, [vanId, countsKey]);

  function saveCounts(next) {
    setCounts(next);
    try {
      localStorage.setItem(countsKey, JSON.stringify(next));
    } catch {}
  }

  function handleCount(id, value) {
    const next = { ...counts };
    if (value === '') delete next[id];
    else next[id] = value;
    saveCounts(next);
  }

  async function handleStock(item, stockLevel) {
    const prev = item.stockLevel;
    setItems((list) => list.map((it) => (it.id === item.id ? { ...it, stockLevel } : it)));
    const res = await fetch('/api/baseline', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, stockLevel }),
    }).catch(() => null);
    if (!res || !res.ok) {
      setItems((list) => list.map((it) => (it.id === item.id ? { ...it, stockLevel: prev } : it)));
      setNotice(`Couldn't save the stock level for ${item.name}. Try again.`);
    } else {
      setNotice(`Saved: ${item.name} now ${stockLevel || '(blank)'}.`);
    }
  }

  const sectionCounts = useMemo(() => {
    const c = {};
    for (const it of items) c[it.section] = (c[it.section] || 0) + 1;
    return c;
  }, [items]);

  const shown = items.filter((it) => active.has(it.section));
  const counted = shown.filter((it) => counts[it.id] !== undefined).length;
  const needAdj = shown.filter((it) => {
    const a = adjustmentFor(it.stockLevel, counts[it.id]);
    return a !== null && a !== 0;
  }).length;

  return (
    <AuditFrame from={from} printLabel="Print / Save as PDF">
      {loading ? (
        <AuditMessage>Loading...</AuditMessage>
      ) : error ? (
        <AuditMessage>{error}</AuditMessage>
      ) : (
        <>
          <SectionToggles
            sections={BASELINE_SECTIONS}
            active={active}
            onChange={setActive}
            counts={sectionCounts}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 print:hidden">
            <p className="text-sm text-muted">
              {shown.length} items · {counted} counted · <span className="text-white">{needAdj} need adjusting</span>
            </p>
            <div className="flex gap-2">
              {counted > 0 && (
                <button
                  onClick={() => window.confirm('Clear every count on this sheet?') && saveCounts({})}
                  className="btn-ghost !h-9 !px-3 !text-xs"
                >
                  Clear counts
                </button>
              )}
              {canEdit && (
                <button
                  onClick={() => setEditStock((v) => !v)}
                  className={`tile-btn !h-9 !px-3 !text-xs ${editStock ? 'is-on' : ''}`}
                >
                  {editStock ? 'Done editing stock levels' : 'Edit stock levels'}
                </button>
              )}
            </div>
          </div>

          {editStock && (
            <p className="text-xs text-muted mb-3 print:hidden">
              Stock levels apply to every van. Change a yellow box and tap away (or press Enter) to save.
            </p>
          )}
          {notice && (
            <p className="text-xs text-muted mb-3 print:hidden" role="status">
              {notice}
            </p>
          )}

          <AuditSheet
            van={van}
            items={items}
            activeSections={active}
            today={todayLong()}
            counts={counts}
            onCountChange={handleCount}
            editStock={editStock}
            onStockChange={handleStock}
          />
        </>
      )}
    </AuditFrame>
  );
}
