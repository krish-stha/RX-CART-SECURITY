/**
 * Minimal line glyphs, one per dosage form. Stroke uses currentColor so the
 * parent controls the color. Kept deliberately simple  the glyph is the
 * "signature" of each tile, so it stays quiet and geometric.
 */
export function DosageGlyph({
  form,
  size = 64,
  className = "",
}: {
  form: string;
  size?: number;
  className?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (form) {
    case "capsule":
      return (
        <svg {...common}>
          <rect x="9" y="16" width="30" height="16" rx="8" transform="rotate(-20 24 24)" />
          <path d="M18.5 12.8 30 32" />
        </svg>
      );
    case "syrup":
      return (
        <svg {...common}>
          <path d="M19 6h10v5l3 4v25a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2V15l3-4V6Z" />
          <path d="M16 24h16" />
        </svg>
      );
    case "injection":
      return (
        <svg {...common}>
          <path d="M30 8l10 10" />
          <path d="M33 15 17 31l-5 1-1 4-3 3" />
          <path d="m27 21 4 4" />
          <path d="m22 26 4 4" />
        </svg>
      );
    case "inhaler":
      return (
        <svg {...common}>
          <path d="M18 18h9a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3V21a3 3 0 0 1 3-3Z" />
          <path d="M27 18l6-8 4 3-6 8" />
          <path d="M18 26h9" />
        </svg>
      );
    case "cream":
      return (
        <svg {...common}>
          <path d="M20 12h8v4l4 24a2 2 0 0 1-2 2.4H18a2 2 0 0 1-2-2.4l4-24v-4Z" />
          <path d="M20 12l8 0" />
          <path d="M22 8h4v4h-4z" />
        </svg>
      );
    case "drops":
      return (
        <svg {...common}>
          <path d="M24 8s10 12 10 20a10 10 0 1 1-20 0c0-8 10-20 10-20Z" />
          <path d="M20 30a4 4 0 0 0 4 4" />
        </svg>
      );
    case "tablet":
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="14" />
          <path d="M14.5 20.5 33.5 27.5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="12" y="12" width="24" height="24" rx="5" />
          <path d="M24 18v12M18 24h12" />
        </svg>
      );
  }
}
