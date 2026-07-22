import { OrderStatus, PaymentMethod, StatusEvent } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

const COD_STEPS: OrderStatus[] = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED"];
const ONLINE_STEPS: OrderStatus[] = ["PLACED", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

const STEP_LABELS: Record<OrderStatus, string> = {
  PLACED: "Order placed",
  PAID: "Payment confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const STEP_ICONS: Record<OrderStatus, string> = {
  PLACED: "📋",
  PAID: "💳",
  PROCESSING: "⚙️",
  SHIPPED: "🚚",
  DELIVERED: "✅",
  CANCELLED: "❌",
};

export default function OrderPipeline({
  status,
  paymentMethod,
  statusHistory = [],
}: {
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  statusHistory?: StatusEvent[];
}) {
  if (status === "CANCELLED") {
    const cancelEvent = statusHistory.find((e) => e.status === "CANCELLED");
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-center gap-3">
          <span className="text-2xl">❌</span>
          <div>
            <p className="font-semibold text-red-800">Order cancelled</p>
            {cancelEvent?.note && (
              <p className="mt-0.5 text-sm text-red-600">{cancelEvent.note}</p>
            )}
            {cancelEvent?.timestamp && (
              <p className="mt-0.5 text-xs text-red-400">
                {formatDateTime(cancelEvent.timestamp)}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const steps = paymentMethod === "cod" ? COD_STEPS : ONLINE_STEPS;
  const currentIndex = steps.indexOf(status);

  const getEventForStep = (s: OrderStatus) =>
    statusHistory.find((e) => e.status === s);

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-max items-start gap-0">
        {steps.map((step, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isFuture = idx > currentIndex;
          const event = getEventForStep(step);

          return (
            <div key={step} className="flex items-start">
              {/* Step node */}
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-lg transition-all ${
                    isDone
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : isCurrent
                      ? "border-emerald-500 bg-white text-emerald-600 shadow-md shadow-emerald-100"
                      : "border-neutral-200 bg-neutral-50 text-neutral-300"
                  }`}
                >
                  {isDone ? "✓" : STEP_ICONS[step]}
                </div>

                <div className="mt-2 w-24 text-center">
                  <p
                    className={`text-xs font-semibold ${
                      isDone || isCurrent
                        ? "text-neutral-900"
                        : "text-neutral-400"
                    }`}
                  >
                    {STEP_LABELS[step]}
                  </p>
                  {event?.timestamp && (
                    <p className="mt-0.5 text-[10px] text-neutral-400">
                      {formatDateTime(event.timestamp)}
                    </p>
                  )}
                  {event?.note && (
                    <p className="mt-1 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] text-neutral-500">
                      {event.note}
                    </p>
                  )}
                </div>
              </div>

              {/* Connector */}
              {idx < steps.length - 1 && (
                <div
                  className={`mt-5 h-0.5 w-16 transition-all ${
                    idx < currentIndex ? "bg-emerald-500" : "bg-neutral-200"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}