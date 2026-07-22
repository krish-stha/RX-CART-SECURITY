"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Medicine } from "@/lib/types";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import BackButton from "@/components/BackButton";
import MedicineThumb from "@/components/MedicineThumb";
import { CartPlusIcon } from "@/components/icons";

export default function MedicineDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, bumpCart } = useAuth();

  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ medicine: Medicine }>(`/medicines/${slug}`)
      .then((d) => setMedicine(d.medicine))
      .catch(() => setNotFound(true));
  }, [slug]);

  const addToCart = async () => {
    if (!user) {
      router.push(`/login?next=/medicines/${slug}`);
      return;
    }
    if (!medicine) return;
    setAdding(true);
    setError("");
    try {
      await api("/cart", {
        method: "POST",
        body: { medicineId: medicine._id, quantity },
      });
      bumpCart(); // updates navbar badge instantly with animation
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setAdding(false);
    }
  };

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">Medicine not found</h1>
        <Link
          href="/medicines"
          className="mt-4 inline-block text-sm underline underline-offset-4"
        >
          Back to catalog
        </Link>
      </div>
    );
  }

  if (!medicine) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-64 animate-pulse rounded-xl bg-neutral-100" />
      </div>
    );
  }

  const maxQty = Math.min(medicine.maxQtyPerOrder, medicine.stock);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <BackButton />

      <div className="grid gap-10 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl border border-neutral-200">
          <MedicineThumb
            name={medicine.name}
            strength={medicine.strength}
            dosageForm={medicine.dosageForm}
            imageUrl={medicine.imageUrl}
            size="lg"
          />
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wide text-neutral-500">
              {medicine.category?.name}
            </span>
            {medicine.requiresPrescription && (
              <Badge tone="dark">Prescription required</Badge>
            )}
          </div>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {medicine.name}
          </h1>
          <p className="mt-1 text-neutral-500">{medicine.genericName}</p>

          <p className="mt-6 text-3xl font-semibold">
            Rs {medicine.price.toLocaleString()}
          </p>

          <p className="mt-6 text-sm leading-relaxed text-neutral-600">
            {medicine.description}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-neutral-100 pt-6 text-sm">
            <div>
              <dt className="text-neutral-500">Form</dt>
              <dd className="mt-0.5 font-medium capitalize">
                {medicine.dosageForm}
              </dd>
            </div>
            {medicine.strength && (
              <div>
                <dt className="text-neutral-500">Strength</dt>
                <dd className="mt-0.5 font-medium">{medicine.strength}</dd>
              </div>
            )}
            <div>
              <dt className="text-neutral-500">Availability</dt>
              <dd className="mt-0.5 font-medium">
                {medicine.stock > 0 ? "In stock" : "Out of stock"}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500">Limit per order</dt>
              <dd className="mt-0.5 font-medium">{medicine.maxQtyPerOrder}</dd>
            </div>
          </dl>

          {medicine.requiresPrescription && (
            <div className="mt-6 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-600">
              A valid prescription is required. Upload yours from your account —
              a licensed pharmacist reviews it before your order ships.
            </div>
          )}

          {medicine.stock > 0 && (
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center rounded-md border border-neutral-300">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-neutral-600 hover:text-neutral-900"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-medium">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="px-3 py-2 text-neutral-600 hover:text-neutral-900"
                >
                  +
                </button>
              </div>
              <Button onClick={addToCart} loading={adding} className="h-10 flex-1">
                <CartPlusIcon />
                Add to cart
              </Button>
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}