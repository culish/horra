import { cache } from "react";
import { connection } from "next/server";
import {
  DEFAULT_USD_RATE,
  specialApproval,
  visaCatalog,
  type Surcharges,
  type VisaProduct,
} from "@/content/visa-catalog";
import { dbConfigured, query } from "@/lib/db";

export type Pricing = { catalog: VisaProduct[]; surcharges: Surcharges; rate: number };

/**
 * Prices set in /admin/prices (USD), surcharges per nationality (%) and the USD→IDR rate, read per
 * request (never at build time). Anything not set, or a database that is missing or down, keeps
 * the defaults in visa-catalog.ts.
 */
export const getPricing = cache(async (): Promise<Pricing> => {
  await connection();
  const surcharges: Surcharges = Object.fromEntries(specialApproval.map((c) => [c, 0]));
  const pricing = { catalog: visaCatalog, surcharges, rate: DEFAULT_USD_RATE };
  if (!dbConfigured()) return pricing;
  try {
    const [rows, settings] = await Promise.all([
      query<{ id: string; standard: number; express: number | null }>(
        "SELECT id, standard, express FROM visa_prices_usd",
      ),
      query<{ k: string; v: string }>("SELECT k, v FROM settings"),
    ]);
    for (const { k, v } of settings) {
      const code = k.replace("surcharge:", "");
      if (code in surcharges) surcharges[code] = Number(v) || 0;
      if (k === "usd_rate" && Number(v) > 0) pricing.rate = Number(v);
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
