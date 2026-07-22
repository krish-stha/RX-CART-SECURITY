import crypto from "crypto";
import { env } from "../config/env";
import { OrderModel } from "../models/order.model";
import { ApiError } from "../utils/apiError";

/* ---------- eSewa ePay v2 ---------- */

const esewaSignature = (message: string): string =>
  crypto
    .createHmac("sha256", env.ESEWA_SECRET_KEY)
    .update(message)
    .digest("base64");

export class PaymentService {
  /** Returns the fields the frontend auto-submits to eSewa's hosted form. */
  buildEsewaForm(orderId: string, amount: number) {
    const transaction_uuid = `${orderId}-${Date.now()}`;
    const total_amount = String(amount);
    const product_code = env.ESEWA_MERCHANT_CODE;

    // Signature must cover exactly these fields, in this order
    const signed_field_names = "total_amount,transaction_uuid,product_code";
    const message = `total_amount=${total_amount},transaction_uuid=${transaction_uuid},product_code=${product_code}`;
    const signature = esewaSignature(message);

    return {
      formUrl: env.ESEWA_FORM_URL,
      fields: {
        amount: total_amount,
        tax_amount: "0",
        total_amount,
        transaction_uuid,
        product_code,
        product_service_charge: "0",
        product_delivery_charge: "0",
        success_url: `${env.CLIENT_URL}/checkout/esewa/callback`,
        failure_url: `${env.CLIENT_URL}/checkout/failed`,
        signed_field_names,
        signature,
      },
    };
  }

  /** Server-side confirmation  never trust the browser redirect alone. */
  async verifyEsewa(encodedData: string) {
    let decoded: {
      transaction_uuid: string;
      total_amount: string;
      product_code: string;
      status: string;
      signature: string;
      signed_field_names: string;
    };
    try {
      decoded = JSON.parse(
        Buffer.from(encodedData, "base64").toString("utf8")
      );
    } catch {
      throw ApiError.badRequest("Malformed payment response");
    }

    // 1) Verify eSewa's signature over the fields it says it signed
    const message = decoded.signed_field_names
      .split(",")
      .map((f) => `${f}=${(decoded as Record<string, string>)[f]}`)
      .join(",");
    const expected = esewaSignature(message);
    if (expected !== decoded.signature) {
      throw ApiError.badRequest("Payment signature verification failed");
    }

    // 2) Independently confirm with eSewa's status API
    const orderId = decoded.transaction_uuid.split("-")[0];
    const order = await OrderModel.findById(orderId);
    if (!order) throw ApiError.notFound("Order not found");

    const url = new URL(env.ESEWA_STATUS_URL);
    url.searchParams.set("product_code", decoded.product_code);
    url.searchParams.set("total_amount", decoded.total_amount);
    url.searchParams.set("transaction_uuid", decoded.transaction_uuid);

    const res = await fetch(url.toString());
    const status = (await res.json()) as { status: string };

    if (status.status !== "COMPLETE") {
      order.paymentStatus = "FAILED";
      await order.save();
      throw ApiError.badRequest("Payment was not completed");
    }

    // 3) Mark paid (idempotent)
    if (order.paymentStatus !== "PAID") {
      order.paymentStatus = "PAID";
      order.status = "PAID";
      order.statusHistory.push({
        status: "PAID",
        timestamp: new Date(),
        note: `eSewa payment confirmed. Ref: ${decoded.transaction_uuid}`,
      });
      order.paymentRef = decoded.transaction_uuid;
      await order.save();
    }
    return order;
  }

  /* ---------- Khalti KPG v2 ---------- */

  async initiateKhalti(orderId: string, amount: number, customer: { name: string; email: string }) {
    if (!env.KHALTI_SECRET_KEY)
      throw ApiError.badRequest("Khalti is not configured");

    const res = await fetch(`${env.KHALTI_BASE_URL}/epayment/initiate/`, {
      method: "POST",
      headers: {
        Authorization: `key ${env.KHALTI_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        return_url: `${env.CLIENT_URL}/checkout/khalti/callback`,
        website_url: env.CLIENT_URL,
        amount: amount * 100, // Khalti works in paisa
        purchase_order_id: orderId,
        purchase_order_name: `RxCart order ${orderId.slice(-8)}`,
        customer_info: { name: customer.name, email: customer.email },
      }),
    });

    const data = (await res.json()) as { pidx?: string; payment_url?: string; detail?: string };
    if (!res.ok || !data.pidx || !data.payment_url) {
      throw ApiError.badRequest(data.detail ?? "Could not start Khalti payment");
    }
    return { pidx: data.pidx, paymentUrl: data.payment_url };
  }

  /** Server-side lookup the only source of truth for Khalti status. */
  async verifyKhalti(pidx: string, purchaseOrderId: string) {
    if (!env.KHALTI_SECRET_KEY)
      throw ApiError.badRequest("Khalti is not configured");

    const res = await fetch(`${env.KHALTI_BASE_URL}/epayment/lookup/`, {
      method: "POST",
      headers: {
        Authorization: `key ${env.KHALTI_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pidx }),
    });

    const data = (await res.json()) as {
      status: string;
      transaction_id?: string;
    };

    const order = await OrderModel.findById(purchaseOrderId);
    if (!order) throw ApiError.notFound("Order not found");

    if (data.status !== "Completed") {
      if (order.paymentStatus !== "PAID") {
        order.paymentStatus = "FAILED";
        await order.save();
      }
      throw ApiError.badRequest(`Payment ${data.status?.toLowerCase() ?? "failed"}`);
    }

    if (order.paymentStatus !== "PAID") {
      order.paymentStatus = "PAID";
      order.status = "PAID";
      order.statusHistory.push({
        status: "PAID",
        timestamp: new Date(),
        note: `Khalti payment confirmed. Ref: ${data.transaction_id ?? pidx}`,
      });
      order.paymentRef = data.transaction_id ?? pidx;
      await order.save();
    }
    return order;
  }
}