import { ActionForm } from "./forms";
import { Card } from "./ui";
import { addNote } from "@/app/admin/actions";
import { formatDateTime, listNotes } from "@/lib/admin/data";

/** Staff notes on a payment or inquiry ("input data tambahan"). */
export async function Notes({ entity, id, canEdit }: { entity: "order" | "inquiry"; id: string; canEdit: boolean }) {
  const notes = await listNotes(entity, id);
  return (
    <Card title="Catatan internal">
      {notes.length === 0 ? (
        <p className="text-sm text-stone">Belum ada catatan.</p>
      ) : (
        <ol className="space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="rounded-[3px] bg-ivory p-3">
              <p className="text-xs text-stone">
                {n.author ?? "User terhapus"} · {formatDateTime(n.created_at)}
              </p>
              <p className="mt-1 whitespace-pre-line text-charcoal">{n.body}</p>
            </li>
          ))}
        </ol>
      )}
      {canEdit && (
        <ActionForm
          action={addNote}
          submit="Tambah catatan"
          className="mt-5"
          fields={[
            { name: "entity", label: "", type: "hidden", defaultValue: entity },
            { name: "entityId", label: "", type: "hidden", defaultValue: id },
            { name: "body", label: "Catatan baru", type: "textarea", hint: "Hanya terlihat oleh staf." },
          ]}
        />
      )}
    </Card>
  );
}
