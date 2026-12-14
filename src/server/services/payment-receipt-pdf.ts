/**
 * Payment invoice PDF for ChatNexGen subscription payments (A4, one page,
 * selectable text). Issued by SAP DigiTech Solutions, which owns and operates
 * ChatNexGen. Used by Super Admin → Payments and the tenant's /subscription.
 *
 * A successful payment renders as an "Invoice" marked PAID. Failed and
 * in-process ones render as a "Transaction Record" with an UNPAID watermark,
 * so every transaction can be documented without looking like money was
 * received.
 */

import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';

import { pdfSafe, wrap } from './prescription-pdf';

export interface ReceiptSnapshot {
  receiptNo: string;
  status: 'paid' | 'created' | 'failed';
  generatedAt: string; // ISO
  issuer: { name: string; product: string; address?: string | null; email?: string | null; phone?: string | null; website?: string | null };
  customer: { name?: string | null; business?: string | null; email: string; phone?: string | null };
  item: { planName: string; description: string; originalPaise: number; discountPaise: number; promoCode?: string | null; amountPaise: number; currency: string };
  payment: {
    provider: string; // razorpay | free | manual
    method?: string | null;
    paymentId?: string | null;
    orderId?: string | null;
    createdAt: string; // ISO
    paidAt?: string | null; // ISO
    confirmedVia?: string | null;
    failureReason?: string | null;
  };
}

const A4: [number, number] = [595.28, 841.89];
const M = 44;
const W = A4[0] - M * 2;

const ACCENT = rgb(0, 0.6, 0.36);
const INK = rgb(0.11, 0.12, 0.14);
const MUTED = rgb(0.42, 0.45, 0.5);
const LINE = rgb(0.86, 0.88, 0.9);
const SOFT = rgb(0.965, 0.973, 0.98);

/** Rs. 1,999.00 (standard PDF fonts have no rupee sign). */
export function receiptMoney(paise: number, currency = 'INR'): string {
  const value = (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency === 'INR' ? `Rs. ${value}` : `${currency} ${value}`;
}

/** 14 Dec 2026, 11:42 AM IST */
export function receiptDate(iso: string | null | undefined, withTime = true): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const date = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  if (!withTime) return date;
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).toUpperCase();
  return `${date}, ${time} IST`;
}

const METHOD: Record<string, string> = { card: 'Card', upi: 'UPI', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay later', bank_transfer: 'Bank transfer' };
export const methodLabel = (p: ReceiptSnapshot['payment']) =>
  p.provider === 'free' ? 'Promo code (no payment due)' : p.provider === 'manual' ? 'Manual (UPI / bank transfer)' : p.method ? METHOD[p.method] ?? p.method : '-';

const STATUS = {
  paid: { label: 'PAID', color: ACCENT },
  created: { label: 'IN PROCESS', color: rgb(0.8, 0.5, 0.05) },
  failed: { label: 'FAILED', color: rgb(0.82, 0.18, 0.2) },
} as const;

export async function renderPaymentReceiptPdf(snap: ReceiptSnapshot, logo?: Uint8Array | null): Promise<Uint8Array> {
  const paid = snap.status === 'paid';
  const doc = await PDFDocument.create();
  doc.setTitle(`${paid ? 'Invoice' : 'Transaction Record'} ${snap.receiptNo}`);
  doc.setAuthor(pdfSafe(snap.issuer.name));
  doc.setSubject(`${snap.issuer.product} subscription - ${pdfSafe(snap.customer.email)}`);
  doc.setCreator(`${snap.issuer.product} by ${snap.issuer.name}`);
  doc.setProducer(snap.issuer.name);
  doc.setCreationDate(new Date(snap.generatedAt));

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let logoImg: PDFImage | null = null;
  if (logo?.length) logoImg = await doc.embedPng(logo).catch(() => null);

  const page: PDFPage = doc.addPage(A4);
  const text = (s: string, x: number, y: number, size = 9, f: PDFFont = font, color = INK) => page.drawText(pdfSafe(s), { x, y, size, font: f, color });
  const right = (s: string, xRight: number, y: number, size = 9, f: PDFFont = font, color = INK) => text(s, xRight - f.widthOfTextAtSize(pdfSafe(s), size), y, size, f, color);

  // Watermark first, so everything else draws over it.
  if (!paid) {
    const mark = 'UNPAID';
    const size = 110;
    page.drawText(mark, { x: A4[0] / 2 - 190, y: A4[1] / 2 - 140, size, font: bold, color: STATUS[snap.status].color, opacity: 0.07, rotate: degrees(35) });
  }

  // ── Header ────────────────────────────────────────────────────────
  let y = A4[1] - M;
  page.drawRectangle({ x: 0, y: A4[1] - 6, width: A4[0], height: 6, color: ACCENT });
  if (logoImg) {
    const s = Math.min(150 / logoImg.width, 26 / logoImg.height);
    page.drawImage(logoImg, { x: M, y: y - logoImg.height * s, width: logoImg.width * s, height: logoImg.height * s });
  } else {
    text(snap.issuer.product, M, y - 18, 18, bold, ACCENT);
  }

  right(paid ? 'INVOICE' : 'TRANSACTION RECORD', M + W, y - 14, 15, bold);
  right(`${paid ? 'Invoice No.' : 'Ref No.'} ${snap.receiptNo}`, M + W, y - 30, 9, bold, MUTED);
  right(`Date: ${receiptDate(snap.payment.paidAt ?? snap.payment.createdAt, false)}`, M + W, y - 43, 9, font, MUTED);
  // Status pill
  const st = STATUS[snap.status];
  const pillW = bold.widthOfTextAtSize(st.label, 8) + 16;
  page.drawRectangle({ x: M + W - pillW, y: y - 64, width: pillW, height: 15, color: st.color, opacity: 0.12, borderColor: st.color, borderWidth: 0.8 });
  text(st.label, M + W - pillW + 8, y - 59.5, 8, bold, st.color);

  // Issuer block
  let iy = y - 44;
  text(snap.issuer.name, M, iy, 12, bold);
  iy -= 12;
  text(`${snap.issuer.product} is a product of ${snap.issuer.name}`, M, iy, 8, font, MUTED);
  iy -= 11;
  for (const l of [snap.issuer.address, [snap.issuer.email, snap.issuer.phone].filter(Boolean).join('  |  '), snap.issuer.website]) {
    if (!l) continue;
    for (const w of wrap(l, font, 8, W * 0.55)) {
      text(w, M, iy, 8, font, MUTED);
      iy -= 10;
    }
  }
  y = Math.min(iy, y - 72) - 8;
  page.drawRectangle({ x: M, y, width: W, height: 1.4, color: ACCENT });
  y -= 22;

  // ── Billed to / payment details ───────────────────────────────────
  const colW = (W - 16) / 2;
  const block = (title: string, x: number, rows: Array<[string, string | null | undefined]>) => {
    let by = y;
    text(title.toUpperCase(), x, by, 7.5, bold, ACCENT);
    by -= 14;
    for (const [k, v] of rows) {
      if (!v) continue;
      if (k) {
        text(k, x, by, 8, font, MUTED);
        const lines = wrap(v, bold, 8.5, colW - 78);
        lines.forEach((l, i) => text(l, x + 78, by - i * 10.5, 8.5, bold));
        by -= Math.max(1, lines.length) * 10.5 + 3;
      } else {
        for (const l of wrap(v, bold, 9.5, colW)) {
          text(l, x, by, 9.5, bold);
          by -= 12;
        }
      }
    }
    return by;
  };
  const leftEnd = block('Billed to', M, [
    ['', snap.customer.business || snap.customer.name || snap.customer.email],
    ['Name', snap.customer.business ? snap.customer.name : null],
    ['Email', snap.customer.email],
    ['Phone', snap.customer.phone],
  ]);
  const rightEnd = block('Payment details', M + colW + 16, [
    ['Method', methodLabel(snap.payment)],
    ['Gateway', snap.payment.provider === 'razorpay' ? 'Razorpay' : null],
    ['Payment ID', snap.payment.paymentId],
    ['Order ID', snap.payment.orderId],
    [paid ? 'Paid on' : 'Started on', receiptDate(paid ? snap.payment.paidAt ?? snap.payment.createdAt : snap.payment.createdAt)],
    ['Status', paid ? 'Success - payment received' : snap.status === 'failed' ? 'Failed' : 'In process - payment not completed yet'],
  ]);
  y = Math.min(leftEnd, rightEnd) - 14;

  // ── Items table ───────────────────────────────────────────────────
  const cols = [
    { title: 'Description', x: M + 10 },
    { title: 'Period', x: M + W * 0.6 },
  ];
  page.drawRectangle({ x: M, y: y - 20, width: W, height: 20, color: SOFT, borderColor: LINE, borderWidth: 0.6 });
  cols.forEach((c) => text(c.title.toUpperCase(), c.x, y - 13, 7.5, bold, MUTED));
  right('AMOUNT', M + W - 10, y - 13, 7.5, bold, MUTED);
  y -= 20;

  const descLines = wrap(snap.item.description, font, 9, W * 0.55 - 12);
  // Title baseline at -14, description lines from -26; leave room below the last one.
  const rowH = Math.max(30, 26 + (descLines.length - 1) * 11 + 12);
  text(`${snap.item.planName} plan`, M + 10, y - 14, 9.5, bold);
  descLines.forEach((l, i) => text(l, M + 10, y - 26 - i * 11, 8.5, font, MUTED));
  text('1 month', cols[1].x, y - 14, 9);
  right(receiptMoney(snap.item.originalPaise, snap.item.currency), M + W - 10, y - 14, 9.5);
  y -= rowH;
  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.6, color: LINE });

  // Totals
  y -= 16;
  const totals: Array<[string, string, boolean]> = [['Subtotal', receiptMoney(snap.item.originalPaise, snap.item.currency), false]];
  if (snap.item.discountPaise > 0) totals.push([`Discount${snap.item.promoCode ? ` (${snap.item.promoCode})` : ''}`, `- ${receiptMoney(snap.item.discountPaise, snap.item.currency)}`, false]);
  for (const [k, v] of totals) {
    text(k, M + W * 0.6, y, 9, font, MUTED);
    right(v, M + W - 10, y, 9);
    y -= 15;
  }
  y -= 4;
  page.drawRectangle({ x: M + W * 0.55, y: y - 12, width: W * 0.45, height: 28, color: paid ? rgb(0.92, 0.97, 0.94) : SOFT, borderColor: paid ? ACCENT : LINE, borderWidth: 0.8 });
  text(paid ? 'Total paid' : 'Amount due', M + W * 0.6, y - 2, 10.5, bold);
  right(receiptMoney(snap.item.amountPaise, snap.item.currency), M + W - 10, y - 2, 12, bold, paid ? ACCENT : INK);
  y -= 40;

  // Notice for unpaid transactions
  if (!paid) {
    const msg =
      snap.status === 'failed'
        ? `This payment did not go through, so no money was received for it.${snap.payment.failureReason ? ` Reason: ${snap.payment.failureReason}` : ''}`
        : 'This payment is in process: checkout was started but the payment has not been completed, so no money has been received for it yet.';
    const lines = wrap(msg, font, 8.5, W - 24);
    const h = 14 + lines.length * 11;
    page.drawRectangle({ x: M, y: y - h, width: W, height: h, color: rgb(1, 0.97, 0.93), borderColor: st.color, borderWidth: 0.6, opacity: 1 });
    lines.forEach((l, i) => text(l, M + 12, y - 15 - i * 11, 8.5, font, INK));
    y -= h + 14;
  } else {
    const thanks = wrap(
      `Thank you for choosing ${snap.issuer.product}. This invoice confirms that ${snap.issuer.name} received the payment above in full for your ${snap.issuer.product} subscription.`,
      font,
      9,
      W,
    );
    thanks.forEach((l, i) => text(l, M, y - i * 12, 9, font, INK));
    y -= thanks.length * 12 + 10;
  }

  // ── Footer ────────────────────────────────────────────────────────
  const fy = M + 30;
  page.drawLine({ start: { x: M, y: fy + 14 }, end: { x: M + W, y: fy + 14 }, thickness: 0.6, color: LINE });
  text(`This is a computer-generated ${paid ? 'invoice' : 'record'} and does not need a signature.`, M, fy, 7.5, font, MUTED);
  text(`${snap.issuer.product} is owned and operated by ${snap.issuer.name}.${snap.issuer.email ? ` Billing questions: ${snap.issuer.email}` : ''}`, M, fy - 11, 7.5, font, MUTED);
  right(`Generated ${receiptDate(snap.generatedAt)}`, M + W, fy - 22, 7, font, MUTED);
  text(`${snap.issuer.name} | ${snap.receiptNo}`, M, fy - 22, 7, bold, MUTED);

  return doc.save();
}
