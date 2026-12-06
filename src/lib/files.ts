import { randomBytes } from "node:crypto";
import { execute, query } from "@/lib/db";

/**
 * Uploaded documents (visa applications, staff attachments). Stored in MySQL so they are never
 * publicly reachable and survive redeploys; only signed-in staff can open them (/admin/files/[id]).
 */

export const MAX_FILE = 5 * 1024 * 1024;
export const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp";
export const isFileId = (v: unknown): v is string => typeof v === "string" && /^[a-f0-9]{32}$/.test(v);

export type FileRow = { id: string; label: string | null; name: string; mime: string; size: number; created_at: Date };

/** The real type from the first bytes: the browser's claim is not trusted. */
export function sniff(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (ascii(0, 4) === "%PDF") return "application/pdf";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (ascii(1, 4) === "PNG" && b[0] === 0x89) return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function saveFile(
  file: File,
  owner: { entity: string; entityId: string; label?: string | null; userId?: number } | null = null,
): Promise<{ ok: true; id: string; name: string } | { ok: false; reason: "size" | "type" }> {
  if (!file.size || file.size > MAX_FILE) return { ok: false, reason: "size" };
  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniff(data);
  if (!mime) return { ok: false, reason: "type" };
  const id = randomBytes(16).toString("hex");
  const name = file.name.replace(/[\u0000-\u001f"\\/]/g, "_").slice(-190) || "dokumen";
  await execute(
    "INSERT INTO files (id, entity, entity_id, label, name, mime, size, data, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      owner?.entity ?? null,
      owner?.entityId ?? null,
      owner?.label?.slice(0, 40) || null,
      name,
      mime,
      data.length,
      data,
      owner?.userId ?? null,
    ],
  );
  return { ok: true, id, name };
}

/** Attaches files uploaded from the public form to the record they belong to. */
export async function linkFiles(entity: string, entityId: string, docs: Record<string, string>) {
  for (const [label, id] of Object.entries(docs))
    await execute("UPDATE files SET entity = ?, entity_id = ?, label = ? WHERE id = ? AND entity IS NULL", [
      entity,
      entityId,
      label.slice(0, 40),
      id,
    ]);
}

/** Uploads that never became part of an order. */
export const purgeOrphans = () =>
  execute("DELETE FROM files WHERE entity IS NULL AND created_at < UTC_TIMESTAMP() - INTERVAL 1 DAY");

export const listFiles = (entity: string, entityId: string) =>
  query<FileRow>(
    "SELECT id, label, name, mime, size, created_at FROM files WHERE entity = ? AND entity_id = ? ORDER BY created_at",
    [entity, entityId],
  );

export async function getFile(id: string) {
  const [row] = await query<FileRow & { data: Buffer; entity: string | null; entity_id: string | null }>(
    "SELECT * FROM files WHERE id = ?",
    [id],
  );
  return row ?? null;
}
