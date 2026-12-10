// Small hand-drawn style illustrations for brew methods. Colours follow the theme tokens.
type Props = { className?: string }

export function V60Art({ className = 'illustration' }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M14 16h36l-12 22H26z" fill="var(--accent-pale)" stroke="var(--accent)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M22 22l3 6M32 22v8M42 22l-3 6" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
      <path d="M10 16h44" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 38h16v4H24z" fill="var(--accent)" />
      <path d="M19 44h26v8a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6z" fill="var(--paper)" stroke="var(--roast)" strokeWidth="2.4" />
      <path d="M21 50h22v2a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4z" fill="var(--roast)" opacity=".85" />
      <path d="M32 6c-2 3 2 4 0 7" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function IcedArt({ className = 'illustration' }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M17 12h30l-4 44a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4z" fill="var(--paper)" stroke="var(--green)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M20 30h24l-2.3 25a3 3 0 0 1-3 3H25.3a3 3 0 0 1-3-3z" fill="var(--roast)" opacity=".85" />
      <rect x="23" y="24" width="9" height="9" rx="2" fill="var(--green-pale)" stroke="var(--green)" strokeWidth="1.8" transform="rotate(-12 27 28)" />
      <rect x="33" y="27" width="8" height="8" rx="2" fill="var(--green-pale)" stroke="var(--green)" strokeWidth="1.8" transform="rotate(14 37 31)" />
      <path d="M38 4l-4 24" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

export function EspressoArt({ className = 'illustration' }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M14 26h30v12a12 12 0 0 1-12 12h-6a12 12 0 0 1-12-12z" fill="var(--paper)" stroke="var(--roast)" strokeWidth="2.4" />
      <path d="M44 30h3a5 5 0 0 1 0 10h-4" fill="none" stroke="var(--roast)" strokeWidth="2.4" />
      <ellipse cx="29" cy="27" rx="13" ry="3" fill="var(--amber)" />
      <path d="M8 54h44" stroke="var(--roast)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 10c-2 3 2 5 0 8M32 8c-2 3 2 5 0 8" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function BeanArt({ className = 'illustration' }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="32" rx="16" ry="22" transform="rotate(28 32 32)" fill="var(--roast)" />
      <path d="M22 16c10 8 2 22 20 32" stroke="var(--amber-pale)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function GrinderArt({ className = 'illustration' }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="20" y="22" width="24" height="34" rx="6" fill="var(--paper)" stroke="var(--roast)" strokeWidth="2.4" />
      <path d="M20 34h24" stroke="var(--roast)" strokeWidth="2" opacity=".5" />
      <path d="M32 22V12h14" stroke="var(--roast)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <circle cx="48" cy="12" r="4" fill="var(--accent)" />
      <rect x="26" y="40" width="12" height="10" rx="2" fill="var(--roast)" opacity=".8" />
    </svg>
  )
}
