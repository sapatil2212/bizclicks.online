import { describe, expect, it } from 'vitest';

import { pdfSafe, safeFileName, tableToDocxBytes, tableToText, zipStore } from './table-export';

const table = {
  title: 'Patients',
  subtitle: 'All patients',
  fileName: 'patients',
  columns: [{ header: 'Name' }, { header: 'Phone' }, { header: 'Notes', width: 2 }],
  rows: [
    ['Asha Patil', '+91 98765 43210', 'Allergic to penicillin & sulfa <check>'],
    ['Ravi', '', 'A very long note that has to wrap across more than one line of the text table output'],
  ],
};

describe('table export', () => {
  it('lays plain text out as a grid with a header row', () => {
    const txt = tableToText(table);
    const lines = txt.split('\r\n');
    expect(lines[0]).toBe('Patients');
    const grid = lines.filter((l) => l.startsWith('|') || l.startsWith('+'));
    // Every grid line has the same width, so columns line up.
    expect(new Set(grid.map((l) => l.length)).size).toBe(1);
    expect(grid.some((l) => /^\| Name\s+\| Phone\s+\| Notes/.test(l))).toBe(true);
    expect(grid.filter((l) => l.startsWith('+=')).length).toBe(1);
    expect(txt).toContain('2 rows');
  });

  it('packs a .docx with a real Word table', () => {
    const bytes = tableToDocxBytes(table);
    // ZIP local header, then the end-of-central-directory record.
    expect([...bytes.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const tail = new DataView(bytes.buffer, bytes.byteOffset + bytes.length - 22, 22);
    expect(tail.getUint32(0, true)).toBe(0x06054b50);
    expect(tail.getUint16(10, true)).toBe(5);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('<w:tbl>');
    expect(text).toContain('<w:tblHeader/>');
    expect(text).toContain('penicillin &amp; sulfa &lt;check&gt;');
    expect((text.match(/<w:tr>/g) ?? []).length).toBe(3);
  });

  it('zips entries uncompressed with correct sizes', () => {
    const z = zipStore([['a.txt', new TextEncoder().encode('hello')]]);
    const v = new DataView(z.buffer);
    expect(v.getUint32(14, true)).toBe(0x3610a686); // CRC-32 of "hello"
    expect(v.getUint32(18, true)).toBe(5);
  });

  it('keeps PDF text to the standard-font character set', () => {
    expect(pdfSafe('₹500 – “ok” · नमस्ते')).toBe('Rs.500 - "ok" - ');
    expect(safeFileName('patient record: Asha/Patil')).toBe('patient-record-Asha-Patil');
  });
});
