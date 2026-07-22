"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import RequireAuth from "@/components/RequireAuth";
import { api, ApiError } from "@/lib/api";
import { Cart, Prescription } from "@/lib/types";
import { useSettings } from "@/context/SettingsContext";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import BackButton from "@/components/BackButton";

type PayMethod = "cod" | "esewa" | "khalti";

const ACCEPTED = "image/jpeg,image/png,image/webp,application/pdf";
const MAX_SIZE = 5 * 1024 * 1024;

function CartView() {
  const router = useRouter();
  const settings = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);

  const [cart, setCart] = useState<Cart | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Rx upload state
  const [selectedRxIds, setSelectedRxIds] = useState<string[]>([]);
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploadErr, setUploadErr] = useState("");

  // Checkout state
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneErr, setPhoneErr] = useState("");
  const [prescriptionId, setPrescriptionId] = useState("");
  const [method, setMethod] = useState<PayMethod>("cod");
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ cart: Cart }>("/cart");
      const items = (data.cart?.items ?? []).filter((i) => i.medicine);
      setCart(data.cart ?? { items: [] });
      setSelectedIds(items.map((i) => i.medicine._id));
    } catch {
      setCart({ items: [] });
    }
  }, []);

  const loadPrescriptions = useCallback(() => {
    api<{ prescriptions: Prescription[] }>("/prescriptions/mine")
      .then((d) =>
        setPrescriptions(d.prescriptions.filter((p) => p.status === "APPROVED"))
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    loadPrescriptions();
  }, [load, loadPrescriptions]);

  const remove = async (medicineId: string) => {
    await api(`/cart/${medicineId}`, { method: "DELETE" });
    load();
  };

  const items = (cart?.items ?? []).filter((i) => i.medicine);
  const selectedItems = items.filter((i) => selectedIds.includes(i.medicine._id));
  const selectedRxItems = selectedItems.filter((i) => i.medicine.requiresPrescription);
  const needsRx = selectedRxItems.length > 0;

  const allSelected = items.length > 0 && selectedIds.length === items.length;

  const toggleItem = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const toggleAll = () =>
    setSelectedIds(allSelected ? [] : items.map((i) => i.medicine._id));

  const toggleRxId = (id: string) =>
    setSelectedRxIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const selectedTotal = selectedItems.reduce(
    (sum, i) => sum + i.medicine.price * i.quantity,
    0
  );

  const validatePhone = (val: string) => {
    const cleaned = val.replace(/\s+/g, "");
    if (!cleaned) return "Contact number is required.";
    if (!/^(\+977)?[9][6-9]\d{8}$/.test(cleaned))
      return "Enter a valid Nepal mobile number (e.g. 9812345678).";
    return "";
  };

  const uploadPrescription = async () => {
    setUploadErr("");
    setUploadMsg("");
    if (!rxFile) { setUploadErr("Select a file first."); return; }
    if (selectedRxIds.length === 0) {
      setUploadErr("Tick at least one medicine this prescription covers.");
      return;
    }
    if (!ACCEPTED.split(",").includes(rxFile.type)) {
      setUploadErr("Only JPEG, PNG, WEBP or PDF files are accepted.");
      return;
    }
    if (rxFile.size > MAX_SIZE) { setUploadErr("File is larger than 5 MB."); return; }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", rxFile);
      formData.append("medicineIds", selectedRxIds.join(","));
      await api("/prescriptions", { method: "POST", formData });
      setUploadMsg(
        "Prescription submitted. Once approved by a pharmacist it will appear in the dropdown below."
      );
      setRxFile(null);
      setSelectedRxIds([]);
      if (fileRef.current) fileRef.current.value = "";
      loadPrescriptions();
    } catch (err) {
      setUploadErr(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const phoneValid = validatePhone(phone) === "";

  const canCheckout =
    selectedItems.length > 0 &&
    address.trim().length >= 5 &&
    phoneValid &&
    (!needsRx || prescriptionId);

  const methods: { key: PayMethod; label: string; enabled: boolean }[] = [
    { key: "cod", label: "Cash on delivery", enabled: settings.payments.cod },
    { key: "esewa", label: "eSewa", enabled: settings.payments.esewa },
    { key: "khalti", label: "Khalti", enabled: settings.payments.khalti },
  ];
  const availableMethods = methods.filter((m) => m.enabled);

  const startGatewayPayment = async (orderId: string, m: PayMethod) => {
    if (m === "esewa") {
      const form = await api<{
        formUrl: string;
        fields: Record<string, string>;
      }>(`/payments/esewa/${orderId}/init`, { method: "POST" });
      const f = document.createElement("form");
      f.method = "POST";
      f.action = form.formUrl;
      for (const [k, v] of Object.entries(form.fields)) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = k;
        input.value = v;
        f.appendChild(input);
      }
      document.body.appendChild(f);
      f.submit();
    } else if (m === "khalti") {
      const res = await api<{ paymentUrl: string }>(
        `/payments/khalti/${orderId}/init`,
        { method: "POST" }
      );
      window.location.href = res.paymentUrl;
    }
  };

  const checkout = async () => {
    setError("");

    // Validate phone before submitting
    const err = validatePhone(phone);
    if (err) { setPhoneErr(err); return; }
    setPhoneErr("");

    setPlacing(true);
    try {
      const body: {
        deliveryAddress: string;
        contactPhone: string;
        prescriptionId?: string;
        paymentMethod: PayMethod;
        selectedMedicineIds: string[];
      } = {
        deliveryAddress: address.trim(),
        contactPhone: phone.trim(),
        paymentMethod: method,
        selectedMedicineIds: selectedIds,
      };
      if (needsRx) body.prescriptionId = prescriptionId;

      const data = await api<{ order: { _id: string } }>("/orders/checkout", {
        method: "POST",
        body,
      });

      if (method === "cod") {
        router.push(`/account/orders?placed=${data.order._id}`);
      } else {
        await startGatewayPayment(data.order._id, method);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
      setPlacing(false);
    }
  };

  if (!cart) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-48 animate-pulse rounded-xl bg-neutral-100" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <BackButton />
      <h1 className="text-2xl font-semibold tracking-tight">Cart</h1>

      {items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-neutral-500">Your cart is empty.</p>
          <Link href="/medicines" className="mt-4 inline-block">
            <Button variant="outline">Browse medicines</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* ── Items list ── */}
          <div>
            {/* Select all row */}
            <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="h-4 w-4 accent-neutral-900"
                />
                SELECT ALL ({items.length} ITEM{items.length !== 1 ? "S" : ""})
              </label>
            </div>

            {/* Item rows */}
            <ul className="mt-3 space-y-3">
              {items.map((item) => {
                const checked = selectedIds.includes(item.medicine._id);
                return (
                  <li
                    key={item.medicine._id}
                    className={`flex items-center gap-4 rounded-xl border px-4 py-4 transition-colors ${
                      checked
                        ? "border-neutral-300 bg-white"
                        : "border-neutral-100 bg-neutral-50 opacity-60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.medicine._id)}
                      className="h-4 w-4 shrink-0 accent-neutral-900"
                    />

                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                      {item.medicine.imageUrl ? (
                        <img
                          src={item.medicine.imageUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xl font-semibold text-neutral-300">
                          {item.medicine.name.charAt(0)}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/medicines/${item.medicine.slug}`}
                          className="truncate font-medium hover:underline"
                        >
                          {item.medicine.name}
                        </Link>
                        {item.medicine.requiresPrescription && (
                          <Badge tone="dark">Rx</Badge>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <button
                          onClick={async () => {
                            if (item.quantity <= 1) return;
                            await api(`/cart/${item.medicine._id}`, {
                              method: "PATCH",
                              body: { quantity: item.quantity - 1 },
                            });
                            load();
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-neutral-300 text-neutral-600 hover:border-neutral-900 hover:text-neutral-900 disabled:opacity-40"
                          disabled={item.quantity <= 1}
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={async () => {
                            if (item.quantity >= item.medicine.maxQtyPerOrder) return;
                            await api(`/cart/${item.medicine._id}`, {
                              method: "PATCH",
                              body: { quantity: item.quantity + 1 },
                            });
                            load();
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-neutral-300 text-neutral-600 hover:border-neutral-900 hover:text-neutral-900 disabled:opacity-40"
                          disabled={item.quantity >= item.medicine.maxQtyPerOrder}
                        >
                          +
                        </button>
                        <span className="text-xs text-neutral-400">
                          max {item.medicine.maxQtyPerOrder}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-semibold text-neutral-900">
                        Rs {(item.medicine.price * item.quantity).toLocaleString()}
                      </p>
                      <p className="text-xs text-neutral-400">
                        Rs {item.medicine.price.toLocaleString()} each
                      </p>
                    </div>

                    <button
                      onClick={() => remove(item.medicine._id)}
                      className="ml-1 shrink-0 text-neutral-300 hover:text-red-500"
                      title="Remove from cart"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14H6L5 6" />
                        <path d="M10 11v6M14 11v6" />
                        <path d="M9 6V4h6v2" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* ── Rx prescription upload panel ── */}
            {needsRx && (
              <div className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50 p-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-bold">
                    Rx
                  </span>
                  <div>
                    <h3 className="font-medium text-indigo-900">
                      Prescription required for selected items
                    </h3>
                    <p className="mt-0.5 text-sm text-indigo-700">
                      Upload your prescription and tick which medicines it covers.
                      A pharmacist will review it — once approved, select it at
                      checkout.
                    </p>
                  </div>
                </div>

                {uploadMsg ? (
                  <div className="mt-4 rounded-lg border border-indigo-200 bg-white px-4 py-3 text-sm text-indigo-800">
                    ✓ {uploadMsg}
                  </div>
                ) : (
                  <>
                    <div className="mt-4 space-y-2">
                      <p className="text-sm font-medium text-indigo-900">
                        Which medicines does this prescription cover?
                      </p>
                      {selectedRxItems.map((item) => (
                        <label
                          key={item.medicine._id}
                          className="flex cursor-pointer items-center gap-3 rounded-lg border border-indigo-200 bg-white px-4 py-3 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={selectedRxIds.includes(item.medicine._id)}
                            onChange={() => toggleRxId(item.medicine._id)}
                            className="h-4 w-4 accent-indigo-600"
                          />
                          <span className="font-medium">{item.medicine.name}</span>
                          <span className="ml-auto text-neutral-400">
                            Qty {item.quantity}
                          </span>
                        </label>
                      ))}
                    </div>

                    <div className="mt-4">
                      <input
                        ref={fileRef}
                        type="file"
                        accept={ACCEPTED}
                        className="hidden"
                        onChange={(e) => {
                          setRxFile(e.target.files?.[0] ?? null);
                          setUploadErr("");
                        }}
                      />
                      <div
                        onClick={() => fileRef.current?.click()}
                        className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-indigo-300 bg-white px-4 py-3 text-sm text-indigo-700 hover:border-indigo-500"
                      >
                        <span>{rxFile ? rxFile.name : "Click to choose file…"}</span>
                        <span className="text-xs text-neutral-400">
                          PDF · JPG · PNG · max 5 MB
                        </span>
                      </div>
                    </div>

                    {uploadErr && (
                      <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                        {uploadErr}
                      </p>
                    )}

                    <Button
                      className="mt-4"
                      loading={uploading}
                      disabled={!rxFile || selectedRxIds.length === 0}
                      onClick={uploadPrescription}
                    >
                      Submit prescription for review
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ── Checkout sidebar ── */}
          <aside className="h-fit rounded-xl border border-neutral-200 p-5">
            <h2 className="font-medium">
              Checkout
              {selectedItems.length < items.length && (
                <span className="ml-2 text-xs font-normal text-neutral-400">
                  ({selectedItems.length} of {items.length} items)
                </span>
              )}
            </h2>

            <div className="mt-4 flex justify-between text-sm">
              <span className="text-neutral-500">Total</span>
              <span className="text-lg font-semibold">
                Rs {selectedTotal.toLocaleString()}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <Input
                id="address"
                label="Delivery address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, city"
                autoComplete="off"
              />

              {/* Contact phone — new field */}
              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-neutral-900"
                >
                  Contact number
                  <span className="ml-1 text-xs font-normal text-neutral-400">
                    (for delivery)
                  </span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  autoComplete="off"
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setPhoneErr("");
                  }}
                  onBlur={() => setPhoneErr(validatePhone(phone))}
                  placeholder="9812345678"
                  className={`mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none transition-colors placeholder:text-neutral-400 focus:border-emerald-500 ${
                    phoneErr ? "border-red-400" : "border-neutral-300"
                  }`}
                />
                {phoneErr ? (
                  <p className="mt-1 text-xs text-red-600">{phoneErr}</p>
                ) : phone && phoneValid ? (
                  <p className="mt-1 text-xs text-emerald-600">✓ Valid number</p>
                ) : (
                  <p className="mt-1 text-xs text-neutral-400">
                    Nepal mobile number — the delivery person will call this.
                  </p>
                )}
              </div>
            </div>

            {needsRx && (
              <div className="mt-4">
                <label className="block text-sm font-medium">
                  Approved prescription
                </label>
                {prescriptions.length === 0 ? (
                  <div className="mt-2 rounded-md bg-neutral-50 p-3 text-sm text-neutral-600">
                    No approved prescriptions yet. Upload one above — once approved
                    it will appear here.
                  </div>
                ) : (
                  <select
                    value={prescriptionId}
                    onChange={(e) => setPrescriptionId(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="">Select an approved prescription…</option>
                    {prescriptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.originalName} —{" "}
                        {new Date(p.createdAt).toLocaleDateString()}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="mt-4">
              <label className="block text-sm font-medium">Payment method</label>
              <div className="mt-2 space-y-2">
                {availableMethods.map((m) => (
                  <label
                    key={m.key}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors ${
                      method === m.key
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="pay"
                      checked={method === m.key}
                      onChange={() => setMethod(m.key)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    <span className="font-medium">{m.label}</span>
                    {m.key !== "cod" && (
                      <span className="ml-auto text-xs text-neutral-400">
                        Secure gateway
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <Button
              className="mt-5 w-full"
              disabled={!canCheckout}
              loading={placing}
              onClick={checkout}
            >
              {selectedItems.length === 0
                ? "Select items to checkout"
                : method === "cod"
                ? `Place order (${selectedItems.length} item${selectedItems.length !== 1 ? "s" : ""})`
                : `Pay & place order`}
            </Button>

            {items.length > selectedItems.length && (
              <p className="mt-2 text-center text-xs text-neutral-400">
                {items.length - selectedItems.length} unselected item
                {items.length - selectedItems.length !== 1 ? "s" : ""} will stay
                in your cart.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default function CartPage() {
  return (
    <RequireAuth roles={["customer"]}>
      <CartView />
    </RequireAuth>
  );
}