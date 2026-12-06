export function BridgeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M5 20c3-7 7-10 11-10s8 3 11 10" fill="none" stroke="#5b7cff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M4 21h24" stroke="#f5a524" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M10 15v6M16 10v11M22 15v6" stroke="#5b7cff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
