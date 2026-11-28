export function Logo() {
  return (
    <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" fill="none">
      <circle
        cx="20"
        cy="20"
        r="19"
        className="stroke-key-op-bg"
        strokeWidth="1.5"
        strokeDasharray="2 3.2"
      />
      <circle cx="20" cy="20" r="15.5" className="fill-key-op-bg" />
      <rect
        x="13.5"
        y="10"
        width="13"
        height="20"
        rx="3"
        className="stroke-key-op-text"
        strokeWidth="1.7"
      />
      <path d="M17 15h6" className="stroke-logo-accent" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M17 20.5h.01M20 20.5h.01M23 20.5h.01M17 25h.01M20 25h.01M23 25h.01"
        className="stroke-key-op-text"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}
