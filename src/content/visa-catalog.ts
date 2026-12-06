/**
 * Online visa catalogue and prices.
 *
 * Prices in whole US dollars per applicant: the public price list of visas-indonesia.com as of
 * November 2026 (in IDR) converted at 18,400 IDR per USD. Where that list shows a range, `standard`
 * is the lower and `express` the higher price. Midtrans only takes rupiah, so checkout charges the
 * USD total times the rate set in /admin/prices. Names and descriptions live in the dictionaries (apply.visas.<id>).
 *
 * These are the defaults: staff can change every price in /admin/prices (stored in the visa_prices
 * table, read with getVisaCatalog in src/lib/prices.ts). The server always recalculates the amount
 * from that catalogue — the browser never sets a price.
 */

export type VisaCategory = "B" | "C" | "D" | "E";
export type VisaTier = "standard" | "express";

export type VisaProduct = {
  id: string;
  /** Official code shown as a badge */
  code: string;
  category: VisaCategory;
  standard: number;
  express?: number;
};

export const visaCatalog: VisaProduct[] = [
  { id: "b1", code: "B1", category: "B", standard: 49 },
  { id: "b1-ext", code: "B1+", category: "B", standard: 57, express: 73 },
  { id: "c1", code: "C1", category: "C", standard: 147, express: 236 },
  { id: "c2", code: "C2·C6·C10", category: "C", standard: 204, express: 293 },
  { id: "c-ext", code: "C1/D1+", category: "C", standard: 103, express: 212 },
  { id: "c12", code: "C12", category: "C", standard: 326, express: 413 },
  { id: "c9", code: "C9", category: "C", standard: 204, express: 293 },
  { id: "c16", code: "C16", category: "C", standard: 261, express: 353 },
  { id: "artist", code: "C·Art", category: "C", standard: 215, express: 299 },
  { id: "c-titre", code: "C·TdV", category: "C", standard: 236, express: 321 },
  { id: "d-multi", code: "D1·D2", category: "D", standard: 321, express: 614 },
  { id: "d12", code: "D12", category: "D", standard: 476, express: 712 },
  { id: "e33g", code: "E33G", category: "E", standard: 707, express: 908 },
  { id: "e33f", code: "E33F", category: "E", standard: 821, express: 1071 },
  { id: "e33e", code: "E33E", category: "E", standard: 2147, express: 3266 },
  { id: "e31", code: "E31", category: "E", standard: 707, express: 908 },
  { id: "e31-2y", code: "E31·2Y", category: "E", standard: 875, express: 1125 },
  { id: "e33", code: "E33", category: "E", standard: 2147, express: 3266 },
  { id: "kitas-ext", code: "KITAS+", category: "E", standard: 679, express: 734 },
];

export const visaCategories: VisaCategory[] = ["B", "C", "D", "E"];

/** What the traveller wants to do — used to filter the catalogue in plain language. */
export type VisaPurpose = "tourism" | "business" | "invest" | "live" | "extend";
export const visaPurposes: VisaPurpose[] = ["tourism", "business", "invest", "live", "extend"];
export const purposeOf: Record<string, VisaPurpose[]> = {
  b1: ["tourism", "business"],
  "b1-ext": ["extend"],
  c1: ["tourism", "business"],
  c2: ["business"],
  "c-ext": ["extend"],
  c12: ["invest"],
  c9: ["business"],
  c16: ["business"],
  artist: ["business"],
  "c-titre": ["tourism"],
  "d-multi": ["tourism", "business"],
  d12: ["invest"],
  e33g: ["live"],
  e33f: ["live"],
  e33e: ["live"],
  e31: ["live"],
  "e31-2y": ["live"],
  e33: ["live"],
  "kitas-ext": ["extend"],
};

export const getVisa = (id: unknown, catalog = visaCatalog) => catalog.find((v) => v.id === id);

/**
 * Nationalities whose visa needs special immigration approval (ISO 3166-1 alpha-2). Applicants from
 * these countries pay a surcharge, a percentage per country set in /admin/prices (default 0).
 */
export const specialApproval = ["AF", "GN", "IL", "CM", "LR", "NE", "NG", "KP", "SO", "BD"] as const;
export type Surcharges = Record<string, number>;
/** English name of the surcharge, for staff and records */
export const surchargeLabel = (nationality: string) =>
  nationality === "BD"
    ? "Special Immigration & Intel Clearance Required for Visa approval"
    : "Visa with Special Immigration Approval";

export const basePrice = (visa: VisaProduct, tier: VisaTier) =>
  tier === "express" && visa.express ? visa.express : visa.standard;

/** Default rupiah per US dollar until one is set in /admin/prices. */
export const DEFAULT_USD_RATE = 18_400;

/** USD price plus any nationality surcharge (percent, to the cent), and the rupiah amount Midtrans charges. */
export function quote(
  visa: VisaProduct,
  tier: VisaTier,
  nationality: string | undefined,
  { surcharges, rate }: { surcharges: Surcharges; rate: number },
) {
  const base = basePrice(visa, tier);
  const percent = (nationality && surcharges[nationality]) || 0;
  const surcharge = Math.round(base * percent) / 100;
  const total = Math.round((base + surcharge) * 100) / 100;
  return { base, percent, surcharge, total, rate, idr: Math.round(total * rate) };
}

export const lowestPrice = (catalog: VisaProduct[]) => Math.min(...catalog.map((v) => v.standard));
