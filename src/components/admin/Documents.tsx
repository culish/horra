import { ActionForm, ConfirmButton } from "./forms";
import { Card } from "./ui";
import { deleteDocument, uploadDocument } from "@/app/admin/record-actions";
import { formatDateTime } from "@/lib/admin/data";
import { ACCEPT, listFiles } from "@/lib/files";

export const docLabels: Record<string, string> = {
  passport: "Halaman paspor",
  photo: "Pas foto",
  ticket: "Tiket pesawat",
  bank: "Rekening koran",
  address: "Alamat / hotel",
  sponsor: "Surat sponsor",
  kitas: "Visa / KITAS lama",
  other: "Lainnya",
};

/** Documents uploaded by the customer or by staff for a payment or inquiry. */
export async function Documents({
  entity,
  id,
  canEdit,
}: {
  entity: "order" | "inquiry";
  id: string;
  canEdit: boolean;
}) {
  const files = await listFiles(entity, id);
  return (
    <Card title="Dokumen">
      {files.length === 0 ? (
        <p className="text-sm text-stone">Belum ada dokumen.</p>
      ) : (
        <ul className="space-y-2">
          {files.map((f) => (
            <li key={f.id} className="flex items-start justify-between gap-3 rounded-[3px] bg-ivory p-3 text-sm">
              <div className="min-w-0">
                <p className="text-xs text-stone">
                  {docLabels[f.label ?? ""] ?? f.label ?? "Dokumen"} · {Math.ceil(f.size / 1024)} KB ·{" "}
                  {formatDateTime(f.created_at)}
                </p>
                <a href={`/admin/files/${f.id}`} target="_blank" className="break-all text-forest underline">
                  {f.name}
                </a>
              </div>
              {canEdit && (
                <ConfirmButton
                  action={deleteDocument}
                  fields={{ id: f.id }}
                  label="Hapus"
                  confirm={`Hapus dokumen ${f.name}?`}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <ActionForm
          action={uploadDocument}
          submit="Unggah dokumen"
          className="mt-5"
          fields={[
            { name: "entity", label: "", type: "hidden", defaultValue: entity },
            { name: "entityId", label: "", type: "hidden", defaultValue: id },
            {
              name: "label",
              label: "Jenis dokumen",
              type: "select",
              defaultValue: "other",
              options: Object.entries(docLabels).map(([value, label]) => ({ value, label })),
            },
            { name: "file", label: "File", type: "file", accept: ACCEPT, hint: "PDF, JPG, PNG atau WebP, maks. 5 MB." },
          ]}
        />
      )}
    </Card>
  );
}
