export function DietaryBadge({ dietary, className = '' }) {
  const isVeg = dietary === 'veg';
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${
        isVeg
          ? 'text-[#000000]'
          : 'rounded border border-[#5C4E4E] bg-[#5C4E4E] px-2 py-0.5 text-[#D1D0D0]'
      } ${className}`}
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="12"
          height="12"
          rx="1.5"
          stroke={isVeg ? '#000000' : '#D1D0D0'}
          strokeWidth="1.5"
        />
        {isVeg ? (
          <circle cx="7" cy="7" r="3" fill="#000000" />
        ) : (
          <path d="M7 3.5L10.5 10H3.5L7 3.5Z" fill="#D1D0D0" />
        )}
      </svg>
      <span>{isVeg ? 'veg' : 'non-veg'}</span>
    </span>
  );
}
