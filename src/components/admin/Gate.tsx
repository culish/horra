import { Card } from "./ui";

const unreachable =
  "Server database tidak bisa dihubungi. Di Hostinger isi DB_HOST=127.0.0.1 dan DB_PORT=3306 (bukan srvXXXX.hstgr.io atau localhost).";

// Error codes only, never the driver's message: this page is public and that message names the DB user and host.
const hints: Record<string, string> = {
  ENOTFOUND: unreachable,
  ECONNREFUSED: unreachable,
  ETIMEDOUT: unreachable,
  EHOSTUNREACH: unreachable,
  ER_ACCESS_DENIED_ERROR:
    "User atau password database ditolak. Salin DB_USER dan DB_PASSWORD persis dari hPanel (termasuk awalan seperti u123456_). Kalau DB_HOST masih localhost, ganti ke 127.0.0.1.",
  ER_DBACCESS_DENIED_ERROR:
    "User database tidak punya akses ke database ini. Di hPanel, pastikan user tersebut ditautkan ke database di DB_NAME.",
  ER_BAD_DB_ERROR: "Nama database tidak ditemukan. Cek DB_NAME, lengkap dengan awalannya (misalnya u123456_horra).",
};

/** Shown instead of a staff page when the database is not configured or does not answer. */
export function DbMissing({ problem }: { problem: string }) {
  if (problem !== "missing")
    return (
      <div className="mx-auto max-w-xl">
        <Card title="Tidak bisa terhubung ke database">
          <p className="text-ink-soft">
            {hints[problem] ?? "Database menolak koneksi. Cek pengaturan DB_* dan log aplikasi di Hostinger."}
          </p>
          <p className="mt-3 text-sm text-stone">
            Kode: <code>{problem}</code>. Setelah mengubah environment variables, restart atau deploy ulang aplikasi.
          </p>
        </Card>
      </div>
    );
  return (
    <div className="mx-auto max-w-xl">
      <Card title="Database belum disambungkan">
        <p className="text-ink-soft">
          Area admin butuh database MySQL. Buat database di hPanel Hostinger (Websites → Databases → MySQL Databases),
          lalu isi environment variables <code>DB_HOST</code> (127.0.0.1), <code>DB_PORT</code> (3306),{" "}
          <code>DB_USER</code>, <code>DB_PASSWORD</code> dan <code>DB_NAME</code> (atau satu <code>DATABASE_URL</code>),
          serta <code>ADMIN_SETUP_KEY</code> untuk membuat admin pertama. Setelah itu deploy ulang.
        </p>
      </Card>
    </div>
  );
}
