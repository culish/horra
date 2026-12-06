"use client";

import { createPaymentLink } from "@/app/admin/actions";
import { ActionForm, CopyLink, type FieldSpec } from "./forms";

const fields: FieldSpec[] = [
  {
    name: "invoice",
    label: "Nomor invoice",
    placeholder: "Otomatis",
    hint: "Kosongkan untuk nomor otomatis (INV-tahun-urut).",
    half: true,
  },
  {
    name: "amount",
    label: "Jumlah (IDR)",
    required: true,
    placeholder: "3500000",
    hint: "Rupiah bulat, tanpa titik.",
    half: true,
  },
  { name: "description", label: "Keterangan", required: true, placeholder: "Pengurusan Investor KITAS" },
  { name: "customerName", label: "Nama pelanggan", required: true },
  {
    name: "customerEmail",
    label: "Email pelanggan",
    type: "email",
    hint: "Midtrans mengirim bukti bayar ke sini.",
    half: true,
  },
  { name: "customerPhone", label: "Telepon pelanggan", type: "tel", half: true },
  { name: "validDays", label: "Link berlaku (hari)", type: "number", placeholder: "7", defaultValue: "7", half: true },
];

export function PaymentLinkCreator() {
  return (
    <ActionForm action={createPaymentLink} fields={fields} submit="Buat link pembayaran">
      {(state) =>
        state.url && (
          <>
            <p className="text-sm text-charcoal">
              Invoice <strong>{state.invoice}</strong>
              {state.pdf && (
                <>
                  {" · "}
                  <a href={state.pdf} className="text-forest underline">
                    Download PDF
                  </a>
                </>
              )}
            </p>
            <CopyLink url={state.url} expiresAt={state.expiresAt} />
          </>
        )
      }
    </ActionForm>
  );
}
