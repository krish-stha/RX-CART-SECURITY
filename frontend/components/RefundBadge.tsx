import { RefundStatus } from "@/lib/types";

const STYLES: Record<RefundStatus, string> = {
  NONE: "hidden",
  REQUESTED: "bg-amber-100 text-amber-700",
  APPROVED: "bg-sky-100 text-sky-700",
  PROCESSING: "bg-indigo-100 text-indigo-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
};

const LABELS: Record<RefundStatus, string> = {
  NONE: "",
  REQUESTED: "Refund requested",
  APPROVED: "Refund approved",
  PROCESSING: "Refund processing",
  COMPLETED: "Refunded",
  REJECTED: "Refund rejected",
};

export default function RefundBadge({ status }: { status: RefundStatus }) {
  if (status === "NONE") return null;
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}>
      {LABELS[status]}
    </span>
  );
}