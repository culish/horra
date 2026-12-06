import { Card } from "./ui";

/** Shown instead of a staff page when the database variables are missing. */
export function DbMissing() {
  return (
    <div className="mx-auto max-w-xl">
      <Card title="Database belum disambungkan">
        <p className="text-ink-soft">
          Area admin butuh database MySQL. Buat database di hPanel Hostinger (Websites → Databases → MySQL Databases),
          lalu isi environment variables <code>DB_HOST</code>, <code>DB_PORT</code>, <code>DB_USER</code>,{" "}
          <code>DB_PASSWORD</code> dan <code>DB_NAME</code> (atau satu <code>DATABASE_URL</code>), serta{" "}
          <code>ADMIN_SETUP_KEY</code> untuk membuat admin pertama. Setelah itu deploy ulang.
        </p>
      </Card>
    </div>
  );
}
