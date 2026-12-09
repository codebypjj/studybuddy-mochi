// Mochi, the bunny mascot. Reuse this component everywhere the mascot appears.
export default function Mascot({ size = 80, title = 'Mochi the bunny' }) {
  const outline = { stroke: 'var(--color-purple-soft)', strokeWidth: 3 }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* ears */}
      <ellipse cx="44" cy="34" rx="12" ry="28" style={{ fill: '#ffffff', ...outline }} />
      <ellipse cx="76" cy="34" rx="12" ry="28" style={{ fill: '#ffffff', ...outline }} />
      <ellipse cx="44" cy="36" rx="5" ry="18" style={{ fill: 'var(--color-pink)' }} />
      <ellipse cx="76" cy="36" rx="5" ry="18" style={{ fill: 'var(--color-pink)' }} />
      {/* head */}
      <ellipse cx="60" cy="80" rx="38" ry="32" style={{ fill: '#ffffff', ...outline }} />
      {/* cheeks */}
      <circle cx="38" cy="88" r="6" style={{ fill: 'var(--color-pink)', opacity: 0.7 }} />
      <circle cx="82" cy="88" r="6" style={{ fill: 'var(--color-pink)', opacity: 0.7 }} />
      {/* eyes */}
      <circle cx="46" cy="78" r="3.5" style={{ fill: 'var(--color-text)' }} />
      <circle cx="74" cy="78" r="3.5" style={{ fill: 'var(--color-text)' }} />
      {/* nose and mouth */}
      <ellipse cx="60" cy="86" rx="4" ry="3" style={{ fill: '#e58aa8' }} />
      <path
        d="M54 92 Q60 98 66 92"
        style={{ fill: 'none', stroke: 'var(--color-text)', strokeWidth: 2, strokeLinecap: 'round' }}
      />
    </svg>
  )
}
