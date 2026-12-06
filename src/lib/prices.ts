import { cache } from "react";
import { connection } from "next/server";
import { visaCatalog, type VisaProduct } from "@/content/visa-catalog";
import { dbConfigured, query } from "@/lib/db";

/**
 * The visa catalogue with the prices set in /admin/prices. Read per request (never at build time);
 * a visa nobody has edited, or a database that is missing or down, keeps the default price.
 */
export const getVisaCatalog = cache(async (): Promise<VisaProduct[]> => {
  await connection();
  if (!dbConfigured()) return visaCatalog;
  try {
    const rows = await query<{ id: string; standard: number; express: number | null }>(
      "SELECT id, standard, express FROM visa_prices",
    );
    const byId = new Map(rows.map((r) => [r.id, r]));
    return visaCatalog.map((v) => {
      const r = byId.get(v.id);
      return r ? { ...v, standard: Number(r.standard), express: r.express == null ? undefined : Number(r.express) } : v;
    });
  } catch (e) {
    console.error("[prices] using default visa prices:", (e as Error).message);
    return visaCatalog;
  }
});
