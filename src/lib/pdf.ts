/**
 * Minimal one-page A4 PDF (Helvetica), so invoices need no PDF dependency.
 * Coordinates are points from the bottom left. Text is Latin-1; other characters print as "?".
 */
export type PdfOp =
  | { text: string; x: number; y: number; size?: number; bold?: boolean }
  | { line: [number, number, number, number] }
  | { link: string; rect: [number, number, number, number] };

const esc = (s: string) => s.replace(/[^\x20-\x7e\xa0-\xff]/g, "?").replace(/[\\()]/g, "\\$&");

export function pdf(ops: PdfOp[]): Buffer {
  const content = ops
    .map((o) =>
      "text" in o
        ? `BT /${o.bold ? "F2" : "F1"} ${o.size ?? 10} Tf ${o.x} ${o.y} Td (${esc(o.text)}) Tj ET`
        : "line" in o
          ? `0.6 w ${o.line[0]} ${o.line[1]} m ${o.line[2]} ${o.line[3]} l S`
          : "",
    )
    .join("\n");
  const links = ops.filter((o) => "link" in o);
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R /Annots [${links.map((_, i) => `${7 + i} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ...links.map(
      (l) =>
        `<< /Type /Annot /Subtype /Link /Rect [${l.rect.join(" ")}] /Border [0 0 0] /A << /S /URI /URI (${esc(l.link)}) >> >>`,
    ),
  ];
  // Every character is one byte (Latin-1), so string length is the byte offset.
  let out = "%PDF-1.4\n";
  const offsets = objs.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

/** Splits text into lines of at most `max` characters, on spaces where possible. */
export const wrap = (s: string, max: number) =>
  s.match(new RegExp(`.{1,${max}}(\\s|$)|\\S{${max}}`, "g"))?.map((l) => l.trim()) ?? [];
