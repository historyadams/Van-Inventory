import { useEffect, useState } from 'react';
import { TopBar } from '../../components/TopBar';

// Shared screen chrome for the single and multi-van audit pages: the normal
// top bar plus Back / Print controls, all hidden when printing.
export function AuditFrame({ from, printLabel, children }) {
  return (
    <div className="min-h-screen print:min-h-0">
      <style>{`
        @page {
          size: letter portrait;
          margin: 0;
        }
      `}</style>
      <div className="print:hidden">
        <TopBar />
      </div>
      <div className="max-w-5xl mx-auto px-4 py-6 print:p-0 print:max-w-none">
        <div className="flex items-center justify-between gap-3 mb-5 print:hidden">
          <a href={from} className="text-sm text-muted hover:text-white transition">
            &larr; Back to Van Inventory Movement
          </a>
          <button onClick={() => window.print()} className="btn-primary">
            {printLabel}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AuditMessage({ children }) {
  return <p className="text-center text-dim py-16 text-sm">{children}</p>;
}

export function auditBackHref(searchParams) {
  return searchParams.get('from') === 'im' ? '/im' : '/sc';
}

export function todayLong() {
  return new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Which audit sections are switched on, remembered on this device.
const SECTIONS_KEY = 'vim:auditSections';

export function useActiveSections(allKeys) {
  const [active, setActive] = useState(() => new Set(allKeys));
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SECTIONS_KEY) || 'null');
      if (Array.isArray(saved)) setActive(new Set(saved.filter((k) => allKeys.includes(k))));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function update(next) {
    setActive(next);
    try {
      localStorage.setItem(SECTIONS_KEY, JSON.stringify(Array.from(next)));
    } catch {}
  }
  return [active, update];
}

// Toggle boxes for the audit sections. Only the sections switched on show on
// screen and print.
export function SectionToggles({ sections, active, onChange, counts = {} }) {
  function toggle(key) {
    const next = new Set(active);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(next);
  }
  const btn = 'tile-btn !h-10 !px-2 !text-[12px]';
  return (
    <div className="panel p-4 mb-5 print:hidden">
      <div className="flex items-center justify-between mb-3">
        <p className="section-title">Sections on this sheet</p>
        <div className="flex gap-3 text-xs">
          <button onClick={() => onChange(new Set(sections.map((s) => s.key)))} className="text-muted hover:text-white underline">
            All
          </button>
          <button onClick={() => onChange(new Set())} className="text-muted hover:text-white underline">
            None
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {sections.map((s) => (
          <button
            key={s.key}
            onClick={() => toggle(s.key)}
            aria-pressed={active.has(s.key)}
            className={`${btn} ${active.has(s.key) ? 'is-on' : ''}`}
          >
            {s.label}
            {counts[s.key] !== undefined && <span className="opacity-60 font-normal">· {counts[s.key]}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
