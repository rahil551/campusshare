// CampusShare mark: a page on a rounded square. Decorative; the name next to it is the label.
// inverted: white square with a blue page, for use on blue backgrounds.
export default function Logo({ className = 'h-8 w-8', inverted = false }: { className?: string; inverted?: boolean }) {
  const square = inverted ? '#ffffff' : '#1d4ed8';
  const page = inverted ? '#1d4ed8' : '#ffffff';
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={square} />
      <path d="M11 9h8l4 4v10a1 1 0 0 1-1 1H11a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z" fill={page} />
      <path d="M19 9v4h4" fill="none" stroke={square} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13 17h7M13 20h5" stroke={square} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
