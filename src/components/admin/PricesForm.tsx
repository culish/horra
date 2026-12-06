"use client";

import { startTransition, useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import { updatePrices, type FormState } from "@/app/admin/actions";
import { Notice } from "./forms";
import { inputClass } from "./styles";

type Field = {
  name: string;
  label: string;
  value?: string;
  unit?: string;
  required?: boolean;
  type?: "checkbox";
  checked?: boolean;
};
export type PriceCard = { title: string; badge?: string; note?: string; fields: Field[] };

function Input({ f, error }: { f: Field; error?: string }) {
  const id = `f-${f.name}`;
  if (f.type === "checkbox")
    return (
      <label className="col-span-2 flex items-center gap-2.5 text-sm font-semibold text-navy">
        <input id={id} type="checkbox" name={f.name} defaultChecked={f.checked} className="size-4 accent-forest" />
        {f.label}
      </label>
    );
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-navy">
        {f.label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          name={f.name}
          defaultValue={f.value}
          inputMode="decimal"
          required={f.required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className={`${inputClass} pr-14 tabular-nums`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-stone">
          {f.unit}
        </span>
      </div>
      {error && (
        <p id={`${id}-err`} className="mt-1 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

/** Every price as a card; one Save button stores them all. */
export function PricesForm({ sections }: { sections: { title: string; cards: PriceCard[] }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updatePrices, {});
  const save = (
    <button type="submit" disabled={pending} className={buttonClass("primary", "gap-2", "sm")}>
      {pending && <LoaderCircle className="size-4 animate-spin" />}
      Simpan semua harga
    </button>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-8"
      noValidate
    >
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice tone="ok">{state.ok}</Notice>}
      {sections.map((s) => (
        <section key={s.title}>
          <h2 className="mb-3 font-semibold text-navy">{s.title}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {s.cards.map((c) => (
              <div key={c.title} className="flex flex-col gap-4 rounded-[6px] border border-navy/10 bg-white p-5">
                <div>
                  {c.badge && (
                    <span className="rounded-[4px] bg-navy px-2 py-0.5 text-xs font-bold text-ivory">{c.badge}</span>
                  )}
                  <h3 className="mt-2 leading-snug font-semibold text-navy">{c.title}</h3>
                  {c.note && <p className="mt-1 text-sm text-stone">{c.note}</p>}
                </div>
                <div className="mt-auto grid grid-cols-2 gap-3">
                  {c.fields.map((f) => (
                    <Input key={f.name} f={f} error={state.errors?.[f.name]} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="sticky bottom-0 -mx-4 border-t border-navy/10 bg-ivory/95 px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {save}
      </div>
    </form>
  );
}
