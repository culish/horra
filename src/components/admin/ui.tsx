import NextLink from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatIdr, formatUsd } from "@/lib/format";
import { inquiryStatuses, orderStatuses, PAGE_SIZE } from "@/lib/admin/data";

export function PageTitle({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-title font-semibold text-navy">{title}</h1>
        {lead && <p className="mt-1 max-w-[60ch] text-ink-soft">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[6px] border border-navy/10 bg-white p-5 sm:p-6", className)}>
      {title && <h2 className="mb-4 font-semibold text-navy">{title}</h2>}
      {children}
    </section>
  );
}

export function OrderStatus({ status, paid }: { status: string; paid: boolean }) {
  const open = status === "awaiting_payment" || status === "pending";
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        paid ? "bg-[#E7F6EC] text-[#11652F]" : open ? "bg-[#FFF6E0] text-[#8A5A00]" : "bg-[#F1F3F7] text-stone",
      )}
    >
      {orderStatuses[status] ?? status}
    </span>
  );
}

export function InquiryStatus({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        status === "new"
          ? "bg-[#FFF6E0] text-[#8A5A00]"
          : status === "done"
            ? "bg-[#E7F6EC] text-[#11652F]"
            : "bg-[#F1F3F7] text-stone",
      )}
    >
      {inquiryStatuses[status] ?? status}
    </span>
  );
}

export const idr = (n: number) => formatIdr(Number(n), "id");
export const usd = (n: number) => formatUsd(Number(n), "id");

export function Pagination({
  base,
  page,
  total,
  params,
}: {
  base: string;
  page: number;
  total: number;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    q.set("page", String(p));
    return `${base}?${q}`;
  };
  return (
    <nav aria-label="Halaman" className="mt-4 flex items-center gap-3 text-sm">
      {page > 1 && (
        <NextLink href={href(page - 1)} className="font-semibold text-forest underline underline-offset-4">
          ← Sebelumnya
        </NextLink>
      )}
      <span className="text-stone">
        Halaman {page} dari {pages}
      </span>
      {page < pages && (
        <NextLink href={href(page + 1)} className="font-semibold text-forest underline underline-offset-4">
          Berikutnya →
        </NextLink>
      )}
    </nav>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[6px] border border-dashed border-navy/20 bg-white p-8 text-center text-stone">{children}</p>
  );
}

export function Loading() {
  return <div className="h-64 animate-pulse rounded-[6px] border border-navy/10 bg-white" />;
}

export function DL({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_1fr]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-sm text-stone">{k}</dt>
          <dd className="break-words text-charcoal">{v || "–"}</dd>
        </div>
      ))}
    </dl>
  );
}

export const thClass = "px-3 py-2.5 text-left text-xs font-semibold tracking-wide text-stone uppercase";
export const tdClass = "px-3 py-3 align-top";
