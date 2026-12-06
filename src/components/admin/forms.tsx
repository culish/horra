"use client";

import { startTransition, useActionState, useState, type ReactNode } from "react";
import { AlertCircle, Check, Copy, LoaderCircle } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import type { FormState } from "@/app/admin/actions";
import { inputClass } from "./styles";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

export type FieldSpec = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "tel" | "number" | "textarea" | "select" | "checkbox" | "hidden" | "file";
  accept?: string;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  defaultValue?: string;
  defaultChecked?: boolean;
  options?: { value: string; label: string }[];
  autoComplete?: string;
  half?: boolean;
};

function Field({ f, error }: { f: FieldSpec; error?: string }) {
  const id = `f-${f.name}`;
  if (f.type === "hidden") return <input type="hidden" name={f.name} value={f.defaultValue ?? ""} />;
  const describedBy = [f.hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  if (f.type === "checkbox")
    return (
      <div className="sm:col-span-2">
        <label className="flex items-center gap-2.5 text-[0.95rem] text-charcoal">
          <input type="checkbox" name={f.name} defaultChecked={f.defaultChecked} className="size-4 accent-forest" />
          {f.label}
        </label>
        {f.hint && <p className="mt-1 text-sm text-stone">{f.hint}</p>}
      </div>
    );
  const common = {
    id,
    name: f.name,
    required: f.required,
    defaultValue: f.defaultValue,
    placeholder: f.placeholder,
    autoComplete: f.autoComplete,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  };
  return (
    <div className={f.half ? "" : "sm:col-span-2"}>
      <label htmlFor={id} className="block text-sm font-semibold text-navy">
        {f.label}
        {f.required && <span className="text-[#B42318]"> *</span>}
      </label>
      <div className="mt-1.5">
        {f.type === "textarea" ? (
          <textarea {...common} rows={4} className={cn(inputClass, "py-2.5")} />
        ) : f.type === "select" ? (
          <select {...common} className={inputClass}>
            {f.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...common}
            type={f.type ?? "text"}
            accept={f.accept}
            className={f.type === "file" ? "block w-full py-2 text-sm" : inputClass}
          />
        )}
      </div>
      {f.hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-stone">
          {f.hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "error" | "ok"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-[3px] border px-3.5 py-2.5 text-sm",
        tone === "error" ? "border-[#B42318]/30 bg-[#FEF3F2] text-[#912018]" : "border-forest/25 bg-sand text-navy",
      )}
    >
      {tone === "error" ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
      ) : (
        <Check className="mt-0.5 size-4 shrink-0" />
      )}
      <span>{children}</span>
    </p>
  );
}

/** A form bound to a server action, with field errors and a status line. */
export function ActionForm({
  action,
  fields,
  submit,
  className,
  children,
}: {
  action: Action;
  fields: FieldSpec[];
  submit: string;
  className?: string;
  children?: (state: FormState) => ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    // Submitted by hand so React doesn't reset the fields: on an error the staff member keeps what they typed.
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className={cn("space-y-5", className)}
      noValidate
    >
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice tone="ok">{state.ok}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <Field key={f.name} f={f} error={state.errors?.[f.name]} />
        ))}
      </div>
      <button type="submit" disabled={pending} className={buttonClass("primary", "gap-2", "sm")}>
        {pending && <LoaderCircle className="size-4 animate-spin" />}
        {submit}
      </button>
      {children?.(state)}
    </form>
  );
}

/** A button that runs a server action after the staff member confirms (e.g. delete). */
export function ConfirmButton({
  action,
  fields,
  label,
  confirm,
}: {
  action: (form: FormData) => Promise<void>;
  fields: Record<string, string>;
  label: string;
  confirm: string;
}) {
  return (
    <form action={action} onSubmit={(e) => window.confirm(confirm) || e.preventDefault()}>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" className="text-sm font-semibold text-[#B42318] hover:underline">
        {label}
      </button>
    </form>
  );
}

export function CopyLink({ url, expiresAt }: { url: string; expiresAt?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-[6px] border border-forest/25 bg-sand p-4">
      <p className="text-sm font-semibold text-navy">Link pembayaran siap dikirim ke pelanggan</p>
      <p className="mt-2 font-mono text-[0.8rem] break-all text-charcoal">{url}</p>
      {expiresAt && (
        <p className="mt-1 text-sm text-stone">
          Berlaku sampai{" "}
          {new Intl.DateTimeFormat("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Jakarta",
          }).format(new Date(expiresAt))}
        </p>
      )}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
        className={buttonClass("outline", "mt-3 gap-2", "sm")}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Tersalin" : "Salin link"}
      </button>
    </div>
  );
}
