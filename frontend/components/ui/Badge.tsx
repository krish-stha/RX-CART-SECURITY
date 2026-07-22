const tones = {
  neutral: "bg-neutral-100 text-neutral-700",
  dark: "bg-neutral-900 text-white",
  outline: "border border-neutral-300 text-neutral-700",
  danger: "bg-red-50 text-red-700",
  success: "bg-emerald-50 text-emerald-700",
} as const;

export default function Badge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof tones;
  children: React.ReactNode;
}) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}