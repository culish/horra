"use client";

/** Any unexpected server error in /admin. The digest matches the line in the Hostinger runtime log. */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[6px] border border-navy/10 bg-white p-6">
        <h1 className="text-title font-semibold text-navy">Halaman admin gagal dimuat</h1>
        <p className="mt-2 text-ink-soft">
          Terjadi error di server. Cek log runtime aplikasi di Hostinger
          {digest ? (
            <>
              {" "}
              dan cari kode <code>{digest}</code>
            </>
          ) : null}
          .
        </p>
        <button type="button" onClick={retry} className="mt-4 font-semibold text-forest underline underline-offset-4">
          Coba lagi
        </button>
      </div>
    </main>
  );
}
