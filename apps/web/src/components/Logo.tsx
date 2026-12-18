// CampusShare mark: a page with an emerald corner on a black rounded square.
// inverted: white square with a black page, for dark backgrounds.
// Decorative; the name next to it is the label.
export default function Logo({ className = 'h-9 w-9', inverted = false }: { className?: string; inverted?: boolean }) {
  const square = inverted ? '#ffffff' : '#0a0a0a';
  const page = inverted ? '#0a0a0a' : '#ffffff';
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="10" fill={square} />
      <path d="M11 8h10l6 6v13a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 10 27V9.5A1.5 1.5 0 0 1 11.5 8z" fill={page} />
      <path d="M21 8v6h6z" fill="#00a86b" />
      <path d="M14 19h9M14 23h6" stroke={square} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
