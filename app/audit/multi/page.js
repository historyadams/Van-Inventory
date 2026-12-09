'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuditSheet } from '../AuditSheet';
import {
  AuditFrame,
  AuditMessage,
  SectionToggles,
  auditBackHref,
  todayLong,
  useActiveSections,
} from '../AuditFrame';
import { BASELINE_SECTIONS } from '../../../lib/baselineSeed';

const SECTION_KEYS = BASELINE_SECTIONS.map((s) => s.key);

export default function MultiAuditPageWrapper() {
  return (
    <Suspense fallback={null}>
      <MultiAuditPage />
    </Suspense>
  );
}

// One sheet per van with the stock levels filled in and Count / Adj left
// blank for writing in. Each sheet starts on a new page.
function MultiAuditPage() {
  const searchParams = useSearchParams();
  const vanIdsParam = searchParams.get('vans') || '';
  const from = auditBackHref(searchParams);

  const [vans, setVans] = useState([]);
  const [items, setItems] = useState([]);
  const [active, setActive] = useActiveSections(SECTION_KEYS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const vanIds = vanIdsParam.split(',').map((s) => s.trim()).filter(Boolean);
    if (vanIds.length === 0) {
      setError('No vans specified.');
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
        setError('Could not load the audit sheets.');
        setLoading(false);
        return;
      }
      const all = vansData.vans || [];
      setVans(vanIds.map((id) => ({ id, van: all.find((v) => String(v.id) === String(id)) || null })));
      setItems(baseData.items || []);
      setLoading(false);
    }

    load();
  }, [vanIdsParam]);

  const today = todayLong();
  const sectionCounts = {};
  for (const it of items) sectionCounts[it.section] = (sectionCounts[it.section] || 0) + 1;

  return (
    <AuditFrame
      from={from}
      printLabel={`Print / Save as PDF (${vans.length} van${vans.length === 1 ? '' : 's'})`}
    >
      {loading ? (
        <AuditMessage>Loading...</AuditMessage>
      ) : error ? (
        <AuditMessage>{error}</AuditMessage>
      ) : (
        <>
          <SectionToggles sections={BASELINE_SECTIONS} active={active} onChange={setActive} counts={sectionCounts} />
          <div className="space-y-6 print:space-y-0">
            {vans.map((s, i) => (
              <AuditSheet
                key={s.id}
                van={s.van}
                items={items}
                activeSections={active}
                today={today}
                pageBreakAfter={i < vans.length - 1}
              />
            ))}
          </div>
        </>
      )}
    </AuditFrame>
  );
}
