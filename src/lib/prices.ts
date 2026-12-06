import { cache } from "react";
import { connection } from "next/server";
import {
  DEFAULT_USD_RATE,
  specialApproval,
  visaCatalog,
  type Surcharges,
  type VisaProduct,
} from "@/content/visa-catalog";
import { dbConfigured, execute, query } from "@/lib/db";

export type Pricing = {
  catalog: VisaProduct[];
  surcharges: Surcharges;
  /** Rupiah per USD charged at checkout */
  rate: number;
  /** What staff set in /admin/prices */
  rateSettings: { manual: number; auto: boolean; margin: number };
  /** Daily market rate, when automatic rates are on and one could be fetched */
  live?: { rate: number; at: Date };
};

/** Free daily reference rates (ECB via frankfurter.dev), no API key. */
const RATE_URL = process.env.USD_RATE_URL || "https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR";
const RATE_MAX_AGE = 12 * 60 * 60_000;
let nextTry = 0;

/** The stored market rate, refreshed from RATE_URL when older than 12 hours (retried at most every 10 minutes). */
async function liveRate(stored?: { v: string; updated_at: Date }) {
  const kept = stored && { rate: Number(stored.v), at: new Date(stored.updated_at) };
  if ((kept && Date.now() - kept.at.getTime() < RATE_MAX_AGE) || Date.now() < nextTry) return kept;
  nextTry = Date.now() + 10 * 60_000;
  try {
    const res = await fetch(RATE_URL, { signal: AbortSignal.timeout(4_000), cache: "no-store" });
    const body = (await res.json()) as { rates?: { IDR?: number }; rate?: number };
    const rate = Number(body.rates?.IDR ?? body.rate);
    if (!res.ok || !(rate > 1_000 && rate < 100_000)) throw new Error(`unexpected answer ${res.status}`);
    await execute(
      "INSERT INTO settings (k, v) VALUES ('usd_rate_live', ?) ON DUPLICATE KEY UPDATE v = VALUES(v), updated_at = CURRENT_TIMESTAMP",
      [String(rate)],
    );
    return { rate, at: new Date() };
  } catch (e) {
    console.error("[prices] daily USD rate not updated:", (e as Error).message);
    return kept;
  }
}

/**
 * Prices set in /admin/prices (USD), surcharges per nationality (%) and the USD→IDR rate, read per
 * request (never at build time). Anything not set, or a database that is missing or down, keeps
 * the defaults in visa-catalog.ts.
 */
export const getPricing = cache(async (): Promise<Pricing> => {
  await connection();
  const surcharges: Surcharges = Object.fromEntries(specialApproval.map((c) => [c, 0]));
  const rateSettings = { manual: DEFAULT_USD_RATE, auto: false, margin: 0 };
  const pricing: Pricing = { catalog: visaCatalog, surcharges, rate: DEFAULT_USD_RATE, rateSettings };
  if (!dbConfigured()) return pricing;
  try {
    const [rows, settings] = await Promise.all([
      query<{ id: string; standard: number; express: number | null }>(
        "SELECT id, standard, express FROM visa_prices_usd",
      ),
      query<{ k: string; v: string; updated_at: Date }>("SELECT k, v, updated_at FROM settings"),
    ]);
    const get = (k: string) => settings.find((s) => s.k === k);
    for (const { k, v } of settings) {
      const code = k.replace("surcharge:", "");
      if (code in surcharges) surcharges[code] = Number(v) || 0;
    }
    if (Number(get("usd_rate")?.v) > 0) pricing.rate = rateSettings.manual = Number(get("usd_rate")!.v);
    rateSettings.auto = get("usd_rate_auto")?.v === "1";
    rateSettings.margin = Number(get("usd_rate_margin")?.v) || 0;
    // Automatic: today's market rate plus the margin; the manual rate stays as the fallback.
    if (rateSettings.auto) {
      pricing.live = await liveRate(get("usd_rate_live"));
      if (pricing.live) pricing.rate = Math.round(pricing.live.rate * (1 + rateSettings.margin / 100));
    }
    const byId = new Map(rows.map((r) => [r.id, r]));
    pricing.catalog = visaCatalog.map((v) => {
      const r = byId.get(v.id);
      return r ? { ...v, standard: Number(r.standard), express: r.express == null ? undefined : Number(r.express) } : v;
    });
  } catch (e) {
    console.error("[prices] using default prices:", (e as Error).message);
  }
  return pricing;
});

export const getVisaCatalog = async () => (await getPricing()).catalog;
