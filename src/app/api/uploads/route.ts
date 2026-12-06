import { dbConfigured } from "@/lib/db";
import { MAX_FILE, purgeOrphans, saveFile } from "@/lib/files";

/**
 * Document upload from the public visa form. Returns an id that /api/payments/order attaches to
 * the order; files that are never attached are deleted after a day.
 * shortcut: no rate limit; add one at the platform level if uploads are abused.
 */

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!dbConfigured()) return json({ ok: false, reason: "not_configured" }, 503);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_FILE + 64 * 1024)
    return json({ ok: false, reason: "size" }, 413);
  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return json({ ok: false, reason: "invalid" }, 400);
  }
  if (!(file instanceof File)) return json({ ok: false, reason: "invalid" }, 400);
  try {
    const saved = await saveFile(file);
    if (!saved.ok) return json(saved, 400);
    await purgeOrphans().catch(() => {});
    return json(saved);
  } catch (e) {
    console.error("[uploads] not saved:", (e as Error).message);
    return json({ ok: false, reason: "failed" }, 500);
  }
}
