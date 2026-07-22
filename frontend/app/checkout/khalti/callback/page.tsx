"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";

function KhaltiCallback() {
  const params = useSearchParams();
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    const pidx = params.get("pidx");
    const status = params.get("status");
    const purchase_order_id = params.get("purchase_order_id");

    if (!pidx || !purchase_order_id) {
      setError("Missing payment reference");
      return;
    }
    if (status && status !== "Completed") {
      setError(`Payment ${status.toLowerCase()}`);
      return;
    }
    api<{ orderId: string }>("/payments/khalti/verify", {
      method: "POST",
      body: { pidx, purchase_order_id },
    })
      .then((r) => router.replace(`/account/orders?placed=${r.orderId}`))
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Verification failed")
      );
  }, [params, router]);

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      {error ? (
        <>
          <h1 className="text-xl font-semibold text-red-700">Payment problem</h1>
          <p className="mt-2 text-sm text-neutral-600">{error}</p>
          <button
            onClick={() => router.push("/account/orders")}
            className="mt-6 text-sm font-medium underline underline-offset-4"
          >
            Go to my orders
          </button>
        </>
      ) : (
        <>
          <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-neutral-900 border-t-transparent" />
          <p className="mt-4 text-sm text-neutral-600">Confirming your payment…</p>
        </>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <KhaltiCallback />
    </Suspense>
  );
}