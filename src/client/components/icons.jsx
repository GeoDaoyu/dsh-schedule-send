export function ClockIcon({ size = 14 }) {
  return (
    <svg
      className="dss-glyph"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden={true}
    >
      <circle cx="8" cy="8" r="5.6" stroke="currentColor" strokeWidth={1.4} />
      <path
        d="M8 4.9v3.3l2.1 1.4"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CheckIcon({ size = 14 }) {
  return (
    <svg
      className="dss-glyph"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden={true}
    >
      <path
        d="m3.6 8.4 2.9 2.8 5.9-6"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
