"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, RefreshCw } from "lucide-react";
import Link from "@/components/ui/Link";
import { useI18n, fmt } from "@/i18n/client";
import { purposeOf, visaPurposes, type VisaCategory, type VisaPurpose } from "@/content/visa-catalog";
import { formatIdr, formatUsdApprox } from "@/lib/format";
import { cn } from "@/lib/cn";

export type CatalogItem = {
  id: string;
  code: string;
  category: VisaCategory;
  standard: number;
  express?: number;
  bdStandard: number;
};

type Tab = "all" | VisaPurpose;

/** Cards shown before "Show all" when no purpose is picked */
const INITIAL = 6;

/** Visa cards filtered by what the traveller wants to do, modelled on an online visa portal. */
export function VisaCatalog({ items }: { items: CatalogItem[] }) {
  const { t, locale } = useI18n();
  const v = t.apply.visas;
  const [tab, setTab] = useState<Tab>("all");
  const [expanded, setExpanded] = useState(false);
  const labels = t.apply.catalog;
  const filtered = tab === "all" ? items : items.filter((i) => purposeOf[i.id]?.includes(tab));
  const shown = tab === "all" && !expanded ? filtered.slice(0, INITIAL) : filtered;
  // Foreign visitors see an approximate dollar amount; the Bangladesh price only in the Bengali site
  const showUsd = locale !== "id";
  const showBd = locale === "bn";

  return (
    <div>
      <p id="visa-purpose-label" className="mb-3 font-semibold text-navy">
        {labels.purposeLabel}
      </p>
      <div
        role="tablist"
        aria-labelledby="visa-purpose-label"
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {(["all", ...visaPurposes] as Tab[]).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              "min-h-11 shrink-0 rounded-full border px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors",
              tab === k
                ? "border-navy bg-navy text-ivory"
                : "border-navy/20 bg-white text-navy hover:border-navy/50",
            )}
          >
            {k === "all" ? labels.all : labels.purposes[k]}
          </button>
        ))}
      </div>

      <ul role="tabpanel" className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((item) => {
          const copy = v[item.id as keyof typeof v];
          return (
            <li
              key={item.id}
              className="group relative flex flex-col rounded-[8px] border border-navy/10 bg-white p-6 transition-shadow hover:shadow-[0_18px_40px_-24px_rgb(21_43_129/0.45)]"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-[4px] bg-navy px-2 py-1 text-xs font-bold tracking-wide text-ivory">
                  {item.code}
                </span>
                {showBd && (
                  <span className="rounded-full bg-gold/15 px-2.5 py-1 text-xs font-semibold text-gold-ink">
                    {labels.bdBadge}
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-lg leading-snug font-semibold text-navy">{copy.name}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">{copy.short}</p>
              <dl className="mt-4 space-y-1.5 text-sm text-ink-soft">
                <div className="flex items-center gap-2">
                  <CalendarDays aria-hidden className="size-4 shrink-0 text-forest" />
                  <dt className="sr-only">{labels.stay}</dt>
                  <dd>{copy.stay}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <RefreshCw aria-hidden className="size-4 shrink-0 text-forest" />
                  <dt className="sr-only">{labels.extension}</dt>
                  <dd>{copy.extension}</dd>
                </div>
              </dl>
              <div className="mt-auto pt-6">
                <dl className="space-y-1.5 border-t border-navy/10 pt-4">
                  {(
                    [
                      [t.apply.standard, item.standard],
                      ...(item.express ? [[t.apply.express, item.express] as const] : []),
                    ] as const
                  ).map(([label, amount], i) => (
                    <div key={label} className="flex items-baseline justify-between gap-3">
                      <dt className="text-sm text-stone">{label}</dt>
                      <dd className="text-right">
                        <span
                          className={cn("font-bold tabular-nums", i === 0 ? "text-xl text-navy" : "text-base text-navy/80")}
                        >
                          {formatIdr(amount, locale)}
                        </span>
                        {showUsd && (
                          <span className="block text-xs text-stone tabular-nums">{formatUsdApprox(amount, locale)}</span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
                {showBd && (
                  <p className="mt-2 text-sm font-medium text-gold-ink">
                    {labels.bdPrice}: {formatIdr(item.bdStandard, locale)}
                  </p>
                )}
                <Link
                  href={`/visa-immigration/apply?visa=${item.id}`}
                  className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[3px] bg-navy px-5 text-[0.9375rem] font-semibold text-ivory transition-colors after:absolute after:inset-0 hover:bg-navy-soft"
                >
                  {labels.apply}
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      {tab === "all" && !expanded && filtered.length > INITIAL && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="min-h-11 rounded-[3px] border border-navy/25 bg-white px-6 font-semibold text-navy hover:border-navy/60"
          >
            {fmt(labels.showAll, { count: filtered.length })}
          </button>
        </div>
      )}
      {showUsd && <p className="mt-6 text-sm text-stone">{labels.usdNote}</p>}
    </div>
  );
}
