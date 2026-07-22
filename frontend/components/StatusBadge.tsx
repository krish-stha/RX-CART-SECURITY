import Badge from "@/components/ui/Badge";

const map: Record<string, { tone: "neutral" | "dark" | "outline" | "danger" | "success"; label: string }> = {
  PENDING: { tone: "outline", label: "Pending review" },
  APPROVED: { tone: "success", label: "Approved" },
  REJECTED: { tone: "danger", label: "Rejected" },
  PENDING_PAYMENT: { tone: "outline", label: "Awaiting payment" },
  PAID: { tone: "success", label: "Paid" },
  SHIPPED: { tone: "neutral", label: "Shipped" },
  DELIVERED: { tone: "dark", label: "Delivered" },
  CANCELLED: { tone: "danger", label: "Cancelled" },
};

export default function StatusBadge({ status }: { status: string }) {
  const entry = map[status] ?? { tone: "neutral" as const, label: status };
  return <Badge tone={entry.tone}>{entry.label}</Badge>;
}