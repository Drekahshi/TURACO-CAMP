import { z } from "zod";

const emptyToUndefined = (v: unknown) => (v === "" ? undefined : v);

const envSchema = z.object({
  DATABASE_URL: z.string().min(1).default("file:./dev.db"),
  CANONICAL_ORIGIN: z.string().url().default("http://localhost:3000"),
  MPESA_ENV: z.enum(["mock", "sandbox", "production"]).default("mock"),
  MPESA_CONSUMER_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  MPESA_CONSUMER_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
  MPESA_SHORTCODE: z.string().default("174379"),
  MPESA_PASSKEY: z.preprocess(emptyToUndefined, z.string().optional()),
  MPESA_TRANSACTION_TYPE: z
    .enum(["CustomerPayBillOnline", "CustomerBuyGoodsOnline"])
    .default("CustomerPayBillOnline"),
  MPESA_CALLBACK_BASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  MPESA_WEBHOOK_SECRET: z.string().min(8).default("dev-mpesa-webhook-secret"),
  CRON_SECRET: z.string().min(8).default("dev-cron-secret"),
  ADMIN_SECRET: z.string().min(8).default("dev-admin-secret"),
});

export const env = envSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  CANONICAL_ORIGIN: process.env.CANONICAL_ORIGIN,
  MPESA_ENV: process.env.MPESA_ENV,
  MPESA_CONSUMER_KEY: process.env.MPESA_CONSUMER_KEY,
  MPESA_CONSUMER_SECRET: process.env.MPESA_CONSUMER_SECRET,
  MPESA_SHORTCODE: process.env.MPESA_SHORTCODE,
  MPESA_PASSKEY: process.env.MPESA_PASSKEY,
  MPESA_TRANSACTION_TYPE: process.env.MPESA_TRANSACTION_TYPE,
  MPESA_CALLBACK_BASE_URL: process.env.MPESA_CALLBACK_BASE_URL,
  MPESA_WEBHOOK_SECRET: process.env.MPESA_WEBHOOK_SECRET,
  CRON_SECRET: process.env.CRON_SECRET,
  ADMIN_SECRET: process.env.ADMIN_SECRET,
});
