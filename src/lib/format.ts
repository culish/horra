import { htmlLang, type Locale } from "@/i18n/config";

/** Rupiah, without decimals, in the visitor's language: "Rp 2.700.000" / "IDR 2,700,000" */
export const formatIdr = (n: number, locale: Locale) =>
  new Intl.NumberFormat(locale === "id" ? "id-ID" : htmlLang[locale], {
    style: "currency",
    currency: "IDR",
    currencyDisplay: locale === "id" ? "symbol" : "code",
    maximumFractionDigits: 0,
  }).format(n);

export const formatDate = (d: Date, locale: Locale) =>
  d.toLocaleDateString(htmlLang[locale], { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

/**
 * Indicative rupiah-to-dollar rate for showing approximate US$ amounts to foreign visitors.
 * Payment is always in rupiah. Override with NEXT_PUBLIC_USD_IDR_RATE (IDR per 1 USD).
 * Default: about 18,400 (Bank Indonesia/market rate, early December 2026).
 */
const usdRate = Number(process.env.NEXT_PUBLIC_USD_IDR_RATE) || 18_400;

/** "≈ US$147" — rounded to whole dollars */
export const formatUsdApprox = (idr: number, locale: Locale) =>
  `≈ ${new Intl.NumberFormat(locale === "id" ? "id-ID" : htmlLang[locale], {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  }).format(Math.round(idr / usdRate))}`
    .replace("$", "US$")
    .replace("USUS$", "US$");
