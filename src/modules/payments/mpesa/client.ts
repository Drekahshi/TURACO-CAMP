import crypto from "node:crypto";
import { env } from "@/lib/env";

type CachedToken = { accessToken: string; expiresAtMs: number };
let tokenCache: CachedToken | null = null;

function darajaBaseUrl(): string {
  return env.MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

export function formatDarajaTimestamp(date = new Date()): string {
  // Africa/Nairobi is always UTC+3 (no DST).
  const eat = new Date(date.getTime() + 3 * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${eat.getUTCFullYear()}` +
    `${pad(eat.getUTCMonth() + 1)}` +
    `${pad(eat.getUTCDate())}` +
    `${pad(eat.getUTCHours())}` +
    `${pad(eat.getUTCMinutes())}` +
    `${pad(eat.getUTCSeconds())}`
  );
}

function buildDarajaPassword(timestamp: string): string {
  const passkey = env.MPESA_PASSKEY;
  if (!passkey) {
    throw new Error("MPESA_PASSKEY is required when MPESA_ENV is sandbox or production.");
  }
  return Buffer.from(`${env.MPESA_SHORTCODE}${passkey}${timestamp}`).toString("base64");
}

async function getDarajaAccessToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiresAtMs) {
    return tokenCache.accessToken;
  }
  if (!env.MPESA_CONSUMER_KEY || !env.MPESA_CONSUMER_SECRET) {
    throw new Error("MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET are required for Daraja.");
  }

  const credentials = Buffer.from(`${env.MPESA_CONSUMER_KEY}:${env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const res = await fetch(`${darajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
    method: "GET",
    headers: { Authorization: `Basic ${credentials}` },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Daraja OAuth failed with HTTP ${res.status}`);
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: string };
  if (!data.access_token) {
    throw new Error("Daraja OAuth response missing access_token.");
  }

  const expiresInSec = Number(data.expires_in ?? "3599");
  tokenCache = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + Math.max(60, expiresInSec - 60) * 1000,
  };
  return tokenCache.accessToken;
}

export type StkPushResult =
  | {
      ok: true;
      mode: "mock" | "daraja";
      merchantRequestId: string;
      checkoutRequestId: string;
      customerMessage: string;
    }
  | { ok: false; error: string };

export async function initiateStkPush(params: {
  phoneNumber: string;
  amountKes: number;
  accountReference: string;
  transactionDesc: string;
}): Promise<StkPushResult> {
  if (env.MPESA_ENV === "mock") {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, error: "MPESA_ENV=mock cannot be used in production." };
    }
    const id = crypto.randomBytes(6).toString("hex").toUpperCase();
    return {
      ok: true,
      mode: "mock",
      merchantRequestId: `MOCK-MR-${id}`,
      checkoutRequestId: `ws_CO_MOCK_${id}`,
      customerMessage: "Mock STK prompt created. Use the local simulation button to complete or cancel.",
    };
  }

  try {
    const token = await getDarajaAccessToken();
    const timestamp = formatDarajaTimestamp();
    const password = buildDarajaPassword(timestamp);
    const callbackBase = (env.MPESA_CALLBACK_BASE_URL ?? env.CANONICAL_ORIGIN).replace(/\/+$/, "");
    const callbackUrl = `${callbackBase}/api/webhooks/mpesa/stk?token=${encodeURIComponent(env.MPESA_WEBHOOK_SECRET)}`;

    const res = await fetch(`${darajaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        BusinessShortCode: env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: env.MPESA_TRANSACTION_TYPE,
        Amount: params.amountKes,
        PartyA: params.phoneNumber,
        PartyB: env.MPESA_SHORTCODE,
        PhoneNumber: params.phoneNumber,
        CallBackURL: callbackUrl,
        AccountReference: params.accountReference.slice(0, 12),
        TransactionDesc: params.transactionDesc.slice(0, 13),
      }),
      cache: "no-store",
    });

    const data = (await res.json()) as {
      ResponseCode?: string;
      ResponseDescription?: string;
      MerchantRequestID?: string;
      CheckoutRequestID?: string;
      CustomerMessage?: string;
      errorMessage?: string;
    };

    if (!res.ok || data.ResponseCode !== "0" || !data.CheckoutRequestID || !data.MerchantRequestID) {
      return {
        ok: false,
        error: data.errorMessage ?? data.ResponseDescription ?? `Daraja STK request failed (${res.status}).`,
      };
    }

    return {
      ok: true,
      mode: "daraja",
      merchantRequestId: data.MerchantRequestID,
      checkoutRequestId: data.CheckoutRequestID,
      customerMessage: data.CustomerMessage ?? "Check your phone and enter your M-PESA PIN.",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reach Safaricom Daraja.",
    };
  }
}

export type StkQueryResult =
  | { status: "PENDING" }
  | { status: "SETTLED"; resultCode: number; resultDesc: string };

export async function queryStkStatus(checkoutRequestId: string): Promise<StkQueryResult> {
  if (env.MPESA_ENV === "mock") {
    return { status: "PENDING" };
  }

  try {
    const token = await getDarajaAccessToken();
    const timestamp = formatDarajaTimestamp();
    const password = buildDarajaPassword(timestamp);

    const res = await fetch(`${darajaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        BusinessShortCode: env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      }),
      cache: "no-store",
    });

    const data = (await res.json()) as {
      ResultCode?: string | number;
      ResultDesc?: string;
      errorCode?: string;
    };

    if (!res.ok || data.ResultCode === undefined) {
      return { status: "PENDING" };
    }

    const code = Number(data.ResultCode);
    if (Number.isNaN(code)) {
      return { status: "PENDING" };
    }

    return {
      status: "SETTLED",
      resultCode: code,
      resultDesc: data.ResultDesc ?? (code === 0 ? "Confirmed" : "Payment failed"),
    };
  } catch {
    return { status: "PENDING" };
  }
}
