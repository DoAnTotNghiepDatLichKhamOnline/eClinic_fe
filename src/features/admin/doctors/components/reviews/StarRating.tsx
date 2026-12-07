interface StarRatingProps {
  stars: number;
  vi: boolean;
  /** `sm` in the table, `lg` in the detail modal. */
  size?: "sm" | "lg";
}

/** Filled and empty stars; 1–2 stars in rose so low reviews stand out. Screen readers hear "n/5". */
export function StarRating({ stars, vi, size = "sm" }: StarRatingProps) {
  const filled = Math.max(0, Math.min(5, Math.round(stars)));
  return (
    <span className="inline-flex items-center whitespace-nowrap">
      <span
        aria-hidden="true"
        className={`${filled <= 2 ? "text-rose-600" : "text-amber-500"} ${
          size === "lg" ? "text-2xl tracking-wider" : "text-sm tracking-tight"
        }`}
      >
        {"★".repeat(filled)}
        <span className="text-slate-300">{"☆".repeat(5 - filled)}</span>
      </span>
      <span className="sr-only">{vi ? `${filled}/5 sao` : `${filled}/5 stars`}</span>
    </span>
  );
}
