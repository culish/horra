import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Loading, PageTitle, idr } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/admin/data";
import { PricesForm, type PriceCard } from "@/components/admin/PricesForm";
import { requireUser } from "@/lib/admin/auth";
import { dbProblem } from "@/lib/db";
import { getPricing } from "@/lib/prices";
import { specialApproval, surchargeLabel } from "@/content/visa-catalog";
import { id as messages } from "@/i18n/messages/id";

export const metadata: Metadata = { title: "Harga" };

export default function PricesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  await requireUser("edit");
  const { catalog, surcharges, rate, rateSettings, live } = await getPricing();
  const names = messages.apply.visas;
  const country = new Intl.DisplayNames(["id"], { type: "region" });

  const visas: PriceCard[] = catalog.map((v) => ({
    title: names[v.id as keyof typeof names]?.name ?? v.code,
    badge: v.code,
    fields: [
      { name: `standard:${v.id}`, label: "Standar", unit: "USD", value: String(v.standard), required: true },
      { name: `express:${v.id}`, label: "Express", unit: "USD", value: v.express ? String(v.express) : "" },
    ],
  }));
  const extra: PriceCard[] = [
    {
      title: "Kurs pembayaran",
      note: [
        `Midtrans hanya menerima rupiah: total USD dikali kurs ini. Dipakai sekarang: 1 USD = ${idr(rate)}.`,
        rateSettings.auto
          ? live
            ? `Kurs pasar ${idr(live.rate)} (ECB, ${formatDateTime(live.at)}) + margin, diperbarui otomatis setiap hari.`
            : "Kurs otomatis belum bisa diambil, jadi kurs manual yang dipakai."
          : "Centang Otomatis agar kurs mengikuti kurs pasar harian; kurs manual tetap jadi cadangan.",
      ].join(" "),
      fields: [
        { name: "usd_rate_auto", label: "Otomatis (kurs harian)", type: "checkbox", checked: rateSettings.auto },
        { name: "usd_rate_margin", label: "Margin", unit: "%", value: String(rateSettings.margin) },
        {
          name: "usd_rate",
          label: "Kurs manual",
          unit: "IDR",
          value: String(rateSettings.manual),
          required: true,
        },
      ],
    },
    ...specialApproval.map((c) => ({
      title: country.of(c) ?? c,
      note: surchargeLabel(c),
      fields: [{ name: `surcharge:${c}`, label: "Lebih mahal", unit: "%", value: String(surcharges[c] ?? 0) }],
    })),
  ];

  return (
    <>
      <PageTitle
        title="Harga"
        lead="Harga visa per pemohon dalam dolar AS, langsung tampil di website dan dipakai saat checkout. Kosongkan Express jika visa itu tidak punya layanan express."
      />
      <PricesForm
        sections={[
          { title: "Kurs dan biaya tambahan per negara", cards: extra },
          { title: "Harga visa", cards: visas },
        ]}
      />
    </>
  );
}
