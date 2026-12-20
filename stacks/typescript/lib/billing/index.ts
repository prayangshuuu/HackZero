import "server-only";
import { randomUUID } from "node:crypto";
import { withSchema } from "../database";

export interface BillingPlan {
  id: string;
  name: string;
  priceCents: number;
  currency: string;
  interval: "month";
  features: string[];
}

export interface BillingSubscription {
  planId: string;
  planName: string;
  status: "active" | "trialing" | "canceled";
  currentPeriodEnd: string;
  mode: "demo" | "stripe";
}

export interface BillingInvoice {
  id: string;
  invoiceNumber: string;
  planId: string;
  planName: string;
  amountCents: number;
  currency: string;
  status: "paid" | "open" | "void";
  issuedAt: string;
  dueAt: string;
}

export const BILLING_PLANS: readonly BillingPlan[] = [
  {
    id: "free",
    name: "Free",
    priceCents: 0,
    currency: "USD",
    interval: "month",
    features: ["Core workspace", "Local demo mode", "Community support"],
  },
  {
    id: "starter",
    name: "Starter",
    priceCents: 1900,
    currency: "USD",
    interval: "month",
    features: ["10 workspaces", "Priority support", "Custom exports"],
  },
  {
    id: "pro",
    name: "Pro",
    priceCents: 4900,
    currency: "USD",
    interval: "month",
    features: ["Unlimited workspaces", "Audit logs", "SLA support"],
  },
];

const ensureBillingSchema = withSchema([
  `CREATE TABLE IF NOT EXISTS billing_subscriptions (
    owner TEXT PRIMARY KEY,
    plan_id TEXT NOT NULL,
    status TEXT NOT NULL,
    current_period_end TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS billing_invoices (
    id TEXT PRIMARY KEY,
    owner TEXT NOT NULL,
    invoice_number TEXT NOT NULL,
    plan_id TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL,
    issued_at TEXT NOT NULL,
    due_at TEXT NOT NULL
  )`,
]);

export function findBillingPlan(planId: string): BillingPlan | undefined {
  return BILLING_PLANS.find((plan) => plan.id === planId);
}

function billingMode(): "demo" | "stripe" {
  return process.env.STRIPE_SECRET_KEY?.trim() ? "stripe" : "demo";
}

export async function getSubscription(
  owner: string,
): Promise<BillingSubscription> {
  const db = await ensureBillingSchema();
  const res = await db.execute({
    sql: "SELECT plan_id, status, current_period_end FROM billing_subscriptions WHERE owner = ?",
    args: [owner],
  });
  const row = res.rows[0];
  if (!row) {
    return {
      planId: "free",
      planName: "Free",
      status: "active",
      currentPeriodEnd: new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000,
      ).toISOString(),
      mode: billingMode(),
    };
  }
  const plan = findBillingPlan(String(row.plan_id)) ?? BILLING_PLANS[0];
  return {
    planId: plan.id,
    planName: plan.name,
    status: String(row.status) as BillingSubscription["status"],
    currentPeriodEnd: String(row.current_period_end),
    mode: billingMode(),
  };
}

export async function subscribeToPlan(
  owner: string,
  planId: string,
): Promise<{ subscription: BillingSubscription; invoice: BillingInvoice }> {
  const plan = findBillingPlan(planId);
  if (!plan) {
    throw new Error("Unknown billing plan.");
  }
  const db = await ensureBillingSchema();
  const now = new Date();
  const issuedAt = now.toISOString();
  const periodEnd = new Date(
    now.getTime() + 30 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const dueAt = new Date(
    now.getTime() + 14 * 24 * 60 * 60 * 1000,
  ).toISOString();

  await db.execute({
    sql: `INSERT INTO billing_subscriptions (owner, plan_id, status, current_period_end, updated_at)
          VALUES (?, ?, 'active', ?, ?)
          ON CONFLICT (owner) DO UPDATE SET
            plan_id = excluded.plan_id,
            status = excluded.status,
            current_period_end = excluded.current_period_end,
            updated_at = excluded.updated_at`,
    args: [owner, plan.id, periodEnd, issuedAt],
  });

  const invoice: BillingInvoice = {
    id: randomUUID(),
    invoiceNumber: `INV-${now.getUTCFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
    planId: plan.id,
    planName: plan.name,
    amountCents: plan.priceCents,
    currency: plan.currency,
    status: "paid",
    issuedAt,
    dueAt,
  };

  await db.execute({
    sql: `INSERT INTO billing_invoices (id, owner, invoice_number, plan_id, plan_name, amount_cents, currency, status, issued_at, due_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      invoice.id,
      owner,
      invoice.invoiceNumber,
      invoice.planId,
      invoice.planName,
      invoice.amountCents,
      invoice.currency,
      invoice.status,
      invoice.issuedAt,
      invoice.dueAt,
    ],
  });

  return {
    subscription: {
      planId: plan.id,
      planName: plan.name,
      status: "active",
      currentPeriodEnd: periodEnd,
      mode: billingMode(),
    },
    invoice,
  };
}

export async function listInvoices(owner: string): Promise<BillingInvoice[]> {
  const db = await ensureBillingSchema();
  const res = await db.execute({
    sql: `SELECT id, invoice_number, plan_id, plan_name, amount_cents, currency, status, issued_at, due_at
          FROM billing_invoices WHERE owner = ? ORDER BY issued_at DESC LIMIT 50`,
    args: [owner],
  });
  return res.rows.map((row) => ({
    id: String(row.id),
    invoiceNumber: String(row.invoice_number),
    planId: String(row.plan_id),
    planName: String(row.plan_name),
    amountCents: Number(row.amount_cents),
    currency: String(row.currency),
    status: String(row.status) as BillingInvoice["status"],
    issuedAt: String(row.issued_at),
    dueAt: String(row.due_at),
  }));
}

export async function getInvoice(
  owner: string,
  id: string,
): Promise<BillingInvoice | null> {
  const db = await ensureBillingSchema();
  const res = await db.execute({
    sql: `SELECT id, invoice_number, plan_id, plan_name, amount_cents, currency, status, issued_at, due_at
          FROM billing_invoices WHERE id = ? AND owner = ?`,
    args: [id, owner],
  });
  const row = res.rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    invoiceNumber: String(row.invoice_number),
    planId: String(row.plan_id),
    planName: String(row.plan_name),
    amountCents: Number(row.amount_cents),
    currency: String(row.currency),
    status: String(row.status) as BillingInvoice["status"],
    issuedAt: String(row.issued_at),
    dueAt: String(row.due_at),
  };
}
