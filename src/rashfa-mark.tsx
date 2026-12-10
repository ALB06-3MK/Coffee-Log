import '@fontsource/aref-ruqaa/arabic-700.css'

/**
 * The رشفة wordmark in Ruqaa: a small V60 sits in the gap between ش and ف,
 * and a falling drop replaces the dot of ف.
 * Tatweel keeps both halves joined toward the gap; ڡ is the dotless feh.
 */
export function RashfaMark({ className = '' }: { className?: string }) {
  return (
    <span className={'rashfa-mark ' + className} role="img" aria-label="رشفة">
      <span aria-hidden="true" className="rashfa-start">رشـ</span>
      <svg aria-hidden="true" className="rashfa-v60" viewBox="0 0 24 28">
        <path d="M3 4h18l-7.2 10.5h-3.6z" fill="currentColor" opacity="0.9" />
        <path d="M2 4h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M8.5 16.5h7l-.8 3.5h-5.4z" fill="currentColor" opacity="0.55" />
        <path d="M6.5 22h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      </svg>
      <span aria-hidden="true" className="rashfa-end">
        {/* Zero-width joiners keep ڡ and ة joined while the drop sits on the feh alone. */}
        <span className="rashfa-feh">
          {'ـڡ\u200d'}
          <svg className="rashfa-drop" viewBox="0 0 10 14">
            <path d="M5 0C5 0 0 6.2 0 9.2a5 5 0 0 0 10 0C10 6.2 5 0 5 0z" fill="currentColor" />
          </svg>
        </span>
        {'\u200dة'}
      </span>
    </span>
  )
}
