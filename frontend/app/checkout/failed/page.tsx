import Link from "next/link";

export default function CheckoutFailed() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">Payment cancelled</h1>
      <p className="mt-2 text-sm text-neutral-600">
        Your order is saved as unpaid. You can retry payment from your orders.
      </p>
      <Link
        href="/account/orders"
        className="mt-6 inline-block text-sm font-medium underline underline-offset-4"
      >
        Go to my orders
      </Link>
    </div>
  );
}