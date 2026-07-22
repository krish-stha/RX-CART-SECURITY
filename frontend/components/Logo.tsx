import Link from "next/link";

export default function Logo({ size = 30 }: { size?: number }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="32" height="32" rx="8" fill="#10b981" />
        <path
          d="M16 8v16M8 16h16"
          stroke="white"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="3" fill="#10b981" stroke="white" strokeWidth="1.5" />
      </svg>
      <span className="text-lg font-semibold tracking-tight">
        Rx<span className="text-emerald-500">Cart</span>
      </span>
    </Link>
  );
}