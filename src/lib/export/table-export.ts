/**
 * Client-side exports of tabular data: Excel (.xlsx), PDF, Word (.docx) and
 * plain text. Every format is a real table (header row + columns), not a
 * text dump. The PDF writer also renders multi-section reports
 * (`downloadReportPdf`), used for the patient record.
 *
 * Libraries: `xlsx` and `pdf-lib` (already dependencies) are imported on
 * demand so they never weigh on page load. The .docx is plain WordprocessingML
 * packed by the small store-only ZIP writer below.
 */

import type { PDFFont, PDFPage } from 'pdf-lib';

export type ExportFormat = 'xlsx' | 'pdf' | 'docx' | 'txt';

export interface ExportColumn {
  header: string;
  /** Relative width (default 1). */
  width?: number;
}

export interface ExportTable {
  title: string;
  subtitle?: string;
  columns: ExportColumn[];
  rows: Array<Array<string | number | null | undefined>>;
  /** File name without extension. */
  fileName: string;
}

export const EXPORT_FORMATS: Array<{ id: ExportFormat; label: string; ext: string }> = [
  { id: 'xlsx', label: 'Excel (.xlsx)', ext: 'xlsx' },
  { id: 'pdf', label: 'PDF (.pdf)', ext: 'pdf' },
  { id: 'docx', label: 'Word (.docx)', ext: 'docx' },
  { id: 'txt', label: 'Text (.txt)', ext: 'txt' },
];

type TextTable = Omit<ExportTable, 'rows'> & { rows: string[][] };

const cell = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v));

/** Builds the file for `format` and starts the download. */
export async function exportTable(table: ExportTable, format: ExportFormat): Promise<void> {
  const rows = table.rows.map((r) => table.columns.map((_, i) => cell(r[i])));
  const t: TextTable = { ...table, rows };
  const name = `${safeFileName(table.fileName)}.${format}`;
  if (format === 'xlsx') return saveBlob(await tableToXlsx(t), name);
  if (format === 'pdf') return saveBlob(await renderPdf({ title: t.title, subtitle: t.subtitle, landscape: t.columns.length > 5, blocks: [{ type: 'table', columns: t.columns, rows }] }), name);
  if (format === 'docx') return saveBlob(tableToDocx(t), name);
  return saveBlob(new Blob([tableToText(t)], { type: 'text/plain;charset=utf-8' }), name);
}

export function safeFileName(s: string): string {
  return s.replace(/[^\w.-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'export';
}

/** YYYY-MM-DD in local time, for file names. */
export function fileDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ── Excel ────────────────────────────────────────────────────────────

async function tableToXlsx(t: TextTable): Promise<Blob> {
  const XLSX = await import('xlsx');
  const header = t.columns.map((c) => c.header);
  const ws = XLSX.utils.aoa_to_sheet([header, ...t.rows]);
  ws['!cols'] = t.columns.map((c, i) => ({ wch: Math.min(60, Math.max(c.header.length, ...t.rows.map((r) => Math.max(...r[i].split('\n').map((l) => l.length)))) + 2) }));
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, t.rows.length), c: t.columns.length - 1 } }) };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, t.title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet1');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// ── Plain text ───────────────────────────────────────────────────────

function wrapPlain(text: string, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      let w = word;
      while (w.length > width) {
        if (line) {
          out.push(line);
          line = '';
        }
        out.push(w.slice(0, width));
        w = w.slice(width);
      }
      const next = line ? `${line} ${w}` : w;
      if (next.length <= width) line = next;
      else {
        out.push(line);
        line = w;
      }
    }
    out.push(line);
  }
  return out.length ? out : [''];
}

/** An ASCII grid table that lines up in any monospaced viewer. */
export function tableToText(t: { title: string; subtitle?: string; columns: ExportColumn[]; rows: string[][] }): string {
  const widths = t.columns.map((c, i) => Math.min(40, Math.max(c.header.length, 3, ...t.rows.map((r) => Math.max(...(r[i] ?? '').split('\n').map((l) => l.length))))));
  const rule = (ch: string) => `+${widths.map((w) => ch.repeat(w + 2)).join('+')}+`;
  const line = (cells: string[]) => {
    const wrapped = cells.map((c, i) => wrapPlain(c, widths[i]));
    const height = Math.max(...wrapped.map((w) => w.length));
    return Array.from({ length: height }, (_, k) => `| ${wrapped.map((w, i) => (w[k] ?? '').padEnd(widths[i])).join(' | ')} |`).join('\r\n');
  };
  const out = [t.title, ...(t.subtitle ? [t.subtitle] : []), `Generated ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`, '', rule('-'), line(t.columns.map((c) => c.header)), rule('=')];
  for (const r of t.rows) out.push(line(r), rule('-'));
  if (!t.rows.length) out.push(`| ${'(no rows)'.padEnd(widths.reduce((a, w) => a + w + 3, -3))} |`, rule('-'));
  out.push('', `${t.rows.length} row${t.rows.length === 1 ? '' : 's'}`);
  return out.join('\r\n');
}

// ── Word (.docx) ─────────────────────────────────────────────────────

const xmlEscape = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function docxRun(text: string, props = ''): string {
  return text
    .split('\n')
    .map((part, i) => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${xmlEscape(part)}</w:t></w:r>`)
    .join('');
}

/** The .docx package bytes (exported for tests). */
export function tableToDocxBytes(t: TextTable) {
  const landscape = t.columns.length > 5;
  const pageW = landscape ? 16838 : 11906;
  const pageH = landscape ? 11906 : 16838;
  const margin = 720;
  const usable = pageW - margin * 2;
  const totalWeight = t.columns.reduce((a, c) => a + (c.width ?? 1), 0);
  const colW = t.columns.map((c) => Math.floor((usable * (c.width ?? 1)) / totalWeight));
  const border = (side: string) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="BFC5CC"/>`;
  const tc = (text: string, i: number, head: boolean, zebra: boolean) =>
    `<w:tc><w:tcPr><w:tcW w:w="${colW[i]}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="0F766E"/>' : zebra ? '<w:shd w:val="clear" w:color="auto" w:fill="F3F5F7"/>' : ''}</w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr>${docxRun(text, head ? '<w:b/><w:color w:val="FFFFFF"/><w:sz w:val="18"/>' : '<w:sz w:val="18"/>')}</w:p></w:tc>`;
  const headerRow = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${t.columns.map((c, i) => tc(c.header, i, true, false)).join('')}</w:tr>`;
  const bodyRows = t.rows.map((r, ri) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((v, i) => tc(v, i, false, ri % 2 === 1)).join('')}</w:tr>`).join('');
  const generated = `Generated ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · ${t.rows.length} row${t.rows.length === 1 ? '' : 's'}`;
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
<w:p><w:pPr><w:spacing w:after="40"/></w:pPr>${docxRun(t.title, '<w:b/><w:sz w:val="32"/>')}</w:p>
${t.subtitle ? `<w:p><w:pPr><w:spacing w:after="40"/></w:pPr>${docxRun(t.subtitle, '<w:color w:val="555555"/><w:sz w:val="20"/>')}</w:p>` : ''}
<w:p><w:pPr><w:spacing w:after="160"/></w:pPr>${docxRun(generated, '<w:color w:val="777777"/><w:sz w:val="16"/>')}</w:p>
<w:tbl><w:tblPr><w:tblW w:w="${usable}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>
<w:tblGrid>${colW.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
${headerRow}${bodyRows}</w:tbl>
<w:p/>
<w:sectPr><w:pgSz w:w="${pageW}" w:h="${pageH}"${landscape ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr>
</w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`;
  const files: Array<[string, string]> = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['word/document.xml', doc],
    ['word/styles.xml', styles],
  ];
  return zipStore(files.map(([n, s]) => [n, new TextEncoder().encode(s)]));
}

function tableToDocx(t: TextTable): Blob {
  return new Blob([tableToDocxBytes(t)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

// ── store-only ZIP writer ────────────────────────────────────────────

let crcTable: Uint32Array | null = null;
function crc32(data: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** A ZIP archive with every entry stored uncompressed (valid for OOXML packages). */
export function zipStore(entries: Array<[string, Uint8Array]>): Uint8Array<ArrayBuffer> {
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const nameBytes = enc.encode(name);
    const crc = crc32(data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    locals.push(local, data);
    centrals.push(central);
    offset += local.length + data.length;
  }
  const cdSize = centrals.reduce((a, c) => a + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  const parts = [...locals, ...centrals, end];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// ── PDF (tables and multi-section reports) ───────────────────────────

export type ReportBlock =
  | { type: 'heading'; text: string }
  | { type: 'fields'; items: Array<[string, string | null | undefined]> }
  | { type: 'text'; text: string }
  | { type: 'table'; columns: ExportColumn[]; rows: string[][]; empty?: string };

export interface ReportDoc {
  title: string;
  subtitle?: string;
  landscape?: boolean;
  blocks: ReportBlock[];
}

/** Standard PDF fonts are WinAnsi only: map common symbols and drop the rest. */
export function pdfSafe(text: string | null | undefined): string {
  return (text ?? '')
    .replace(/₹/g, 'Rs.')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/×/g, 'x')
    .replace(/·/g, '-')
    .replace(/[\t ]/g, ' ')
    .replace(/\r/g, '')
    .replace(/[^\x20-\x7e\n¡-ÿ]/g, '');
}

export async function downloadReportPdf(report: ReportDoc, fileName: string): Promise<void> {
  saveBlob(await renderPdf(report), `${safeFileName(fileName)}.pdf`);
}

async function renderPdf(report: ReportDoc): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  type Font = PDFFont;
  type Page = PDFPage;

  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(report.title));
  doc.setCreator('ChatNexGen');
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const size: [number, number] = report.landscape ? [841.89, 595.28] : [595.28, 841.89];
  const M = 32;
  const W = size[0] - M * 2;
  const bottom = M + 18; // room for the footer
  const ink = rgb(0.11, 0.12, 0.14);
  const muted = rgb(0.42, 0.45, 0.5);
  const accent = rgb(0.059, 0.463, 0.431);
  const lineColor = rgb(0.8, 0.82, 0.85);
  const zebra = rgb(0.955, 0.962, 0.97);

  const wrap = (text: string, f: Font, sz: number, width: number): string[] => {
    const out: string[] = [];
    for (const para of pdfSafe(text).split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (f.widthOfTextAtSize(next, sz) <= width) {
          line = next;
          continue;
        }
        if (line) out.push(line);
        let w = word;
        while (f.widthOfTextAtSize(w, sz) > width && w.length > 1) {
          let cut = w.length - 1;
          while (cut > 1 && f.widthOfTextAtSize(w.slice(0, cut), sz) > width) cut -= 1;
          out.push(w.slice(0, cut));
          w = w.slice(cut);
        }
        line = w;
      }
      out.push(line);
    }
    return out.length ? out : [''];
  };

  let page!: Page;
  let y = 0;
  const newPage = () => {
    page = doc.addPage(size);
    y = size[1] - M;
  };
  const ensure = (h: number) => {
    if (y - h < bottom) {
      newPage();
      return true;
    }
    return false;
  };

  // Title block
  newPage();
  for (const l of wrap(report.title, bold, 16, W)) {
    page.drawText(l, { x: M, y: y - 16, size: 16, font: bold, color: ink });
    y -= 20;
  }
  if (report.subtitle) {
    for (const l of wrap(report.subtitle, font, 9.5, W)) {
      page.drawText(l, { x: M, y: y - 10, size: 9.5, font, color: muted });
      y -= 13;
    }
  }
  page.drawText(pdfSafe(`Generated ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`), { x: M, y: y - 9, size: 8, font, color: muted });
  y -= 16;
  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 1, color: accent });
  y -= 12;

  const FS = 8;
  const LH = 10;
  const PAD = 4;

  const drawTable = (columns: ExportColumn[], rows: string[][], opts: { header?: boolean; boldFirst?: boolean } = {}) => {
    const total = columns.reduce((a, c) => a + (c.width ?? 1), 0);
    const widths = columns.map((c) => (W * (c.width ?? 1)) / total);
    const xs = widths.map((_, i) => M + widths.slice(0, i).reduce((a, b) => a + b, 0));
    const maxRowH = size[1] - M - bottom - 40;
    const drawRow = (cells: string[], kind: 'head' | 'body', shade: boolean) => {
      const lines = cells.map((c, i) => wrap(c, kind === 'head' || (opts.boldFirst && i === 0) ? bold : font, FS, widths[i] - PAD * 2));
      let h = Math.max(...lines.map((l) => l.length)) * LH + PAD * 2;
      if (h > maxRowH) h = maxRowH;
      return { lines, h, draw: () => {
        const top = y;
        if (kind === 'head') page.drawRectangle({ x: M, y: top - h, width: W, height: h, color: accent });
        else if (shade) page.drawRectangle({ x: M, y: top - h, width: W, height: h, color: zebra });
        lines.forEach((ls, i) => {
          const f = kind === 'head' || (opts.boldFirst && i === 0) ? bold : font;
          ls.slice(0, Math.floor((h - PAD * 2) / LH)).forEach((l, k) => {
            page.drawText(l, { x: xs[i] + PAD, y: top - PAD - FS - k * LH + 1, size: FS, font: f, color: kind === 'head' ? rgb(1, 1, 1) : ink });
          });
          if (i > 0) page.drawLine({ start: { x: xs[i], y: top }, end: { x: xs[i], y: top - h }, thickness: 0.4, color: lineColor });
        });
        page.drawRectangle({ x: M, y: top - h, width: W, height: h, borderColor: lineColor, borderWidth: 0.5 });
        y -= h;
      } };
    };
    const head = opts.header === false ? null : drawRow(columns.map((c) => c.header), 'head', false);
    if (head) {
      ensure(head.h + LH * 2);
      head.draw();
    }
    rows.forEach((r, ri) => {
      const row = drawRow(r, 'body', ri % 2 === 1);
      if (ensure(row.h) && head) drawRow(columns.map((c) => c.header), 'head', false).draw();
      row.draw();
    });
    y -= 10;
  };

  for (const b of report.blocks) {
    if (b.type === 'heading') {
      ensure(40);
      y -= 4;
      page.drawText(pdfSafe(b.text), { x: M, y: y - 11, size: 11, font: bold, color: accent });
      y -= 16;
      page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.6, color: lineColor });
      y -= 6;
    } else if (b.type === 'text') {
      for (const l of wrap(b.text, font, 9, W)) {
        ensure(12);
        page.drawText(l, { x: M, y: y - 9, size: 9, font, color: ink });
        y -= 12;
      }
      y -= 6;
    } else if (b.type === 'fields') {
      // Two label/value pairs per row.
      const items = b.items.map(([k, v]) => [k, v && String(v).trim() ? String(v) : '-'] as [string, string]);
      const rows: string[][] = [];
      for (let i = 0; i < items.length; i += 2) rows.push([items[i][0], items[i][1], items[i + 1]?.[0] ?? '', items[i + 1]?.[1] ?? '']);
      drawTableFields(rows);
    } else {
      if (!b.rows.length) {
        ensure(14);
        page.drawText(pdfSafe(b.empty ?? 'None recorded.'), { x: M, y: y - 9, size: 9, font, color: muted });
        y -= 18;
      } else drawTable(b.columns, b.rows);
    }
  }

  function drawTableFields(rows: string[][]) {
    const total = 1 + 2 + 1 + 2;
    const widths = [1, 2, 1, 2].map((w) => (W * w) / total);
    const xs = widths.map((_, i) => M + widths.slice(0, i).reduce((a, c) => a + c, 0));
    for (const r of rows) {
      const lines = r.map((c, i) => wrap(c, i % 2 === 0 ? bold : font, FS + 0.5, widths[i] - PAD * 2));
      const h = Math.max(...lines.map((l) => l.length)) * (LH + 0.5) + PAD * 2;
      ensure(h);
      lines.forEach((ls, i) => ls.forEach((l, k) => page.drawText(l, { x: xs[i] + PAD, y: y - PAD - FS - k * (LH + 0.5) + 1, size: FS + 0.5, font: i % 2 === 0 ? bold : font, color: i % 2 === 0 ? muted : ink })));
      page.drawLine({ start: { x: M, y: y - h }, end: { x: M + W, y: y - h }, thickness: 0.4, color: lineColor });
      y -= h;
    }
    y -= 10;
  }

  // Footer: page numbers.
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const label = `Page ${i + 1} of ${pages.length}`;
    p.drawText(label, { x: size[0] - M - font.widthOfTextAtSize(label, 7.5), y: M - 6, size: 7.5, font, color: muted });
    p.drawText(pdfSafe(report.title).slice(0, 90), { x: M, y: M - 6, size: 7.5, font, color: muted });
  });

  const bytes = await doc.save();
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
}
