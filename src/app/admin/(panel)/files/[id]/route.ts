import { connection } from "next/server";
import { requireUser } from "@/lib/admin/auth";
import { getFile, isFileId } from "@/lib/files";

/** Opens an uploaded document, for signed-in staff only. */
export async function GET(_: Request, ctx: RouteContext<"/admin/files/[id]">) {
  await connection();
  await requireUser("view");
  const { id } = await ctx.params;
  const file = isFileId(id) ? await getFile(id) : null;
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "sandbox",
    },
  });
}
