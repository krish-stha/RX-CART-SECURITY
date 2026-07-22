import { DosageGlyph } from "@/components/DosageGlyph";

/**
 * Renders a medicine as a designed, monochrome "packaging" tile.
 * Deterministic per medicine, never overflows, no external image dependency.
 *
 * `size` tunes the glyph + type scale so the same component works in a small
 * card, a large hero tile, or a detail page.
 */
export default function MedicineImage({
  name,
  strength,
  dosageForm,
  size = "md",
  className = "",
}: {
  name: string;
  strength?: string;
  dosageForm: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const glyphSize = size === "lg" ? 96 : size === "sm" ? 40 : 64;
  const nameClass =
    size === "lg"
      ? "text-2xl"
      : size === "sm"
      ? "text-sm"
      : "text-base";

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden bg-[var(--color-paper-soft)] px-5 py-6 ${className}`}
    >
      {/* faint dot grid , texture without noise */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            "radial-gradient(circle, var(--color-line) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      />

      <DosageGlyph form={dosageForm} size={glyphSize} className="relative text-[var(--color-ink)]" />

      <div className="relative min-w-0 text-center">
        <p
          className={`${nameClass} font-semibold leading-tight tracking-tight text-[var(--color-ink)] line-clamp-2`}
          title={name}
        >
          {name}
        </p>
        {strength && (
          <p className="mt-0.5 text-xs font-medium uppercase tracking-wider text-[var(--color-ink-faint)]">
            {strength}
          </p>
        )}
      </div>
    </div>
  );
}
