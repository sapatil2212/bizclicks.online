/**
 * Payment invoice PDF for ChatNexGen subscription payments (A4, one page,
 * selectable text). Used by Super Admin → Payments and the tenant's /subscription.
 *
 * A successful payment renders as an "Invoice" marked PAID. Failed and
 * in-process ones render as a "Transaction Record" with an UNPAID watermark.
 */

import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';

import { pdfSafe, wrap } from './prescription-pdf';

export interface ReceiptSnapshot {
  receiptNo: string;
  status: 'paid' | 'created' | 'failed';
  generatedAt: string; // ISO
  /** `product` is the brand (ChatNexGen); `name` is the parent company (SAP DigiTech Solutions). */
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
const M = 48;
const W = A4[0] - M * 2;

const ACCENT = rgb(0, 0.6, 0.36);
const INK = rgb(0.11, 0.12, 0.14);
const MUTED = rgb(0.42, 0.45, 0.5);
const LINE = rgb(0.86, 0.88, 0.9);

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

const METHOD: Record<string, string> = {
  card: 'Card',
  upi: 'UPI',
  netbanking: 'Net banking',
  wallet: 'Wallet',
  emi: 'EMI',
  paylater: 'Pay later',
  bank_transfer: 'Bank transfer',
  cash: 'Cash',
};

export const methodLabel = (p: ReceiptSnapshot['payment']): string => {
  if (p.provider === 'free') return 'Promo code (no payment due)';
  // Collected offline and recorded by the ChatNexGen team: upi / cash / card, or the mode typed for "other".
  if (p.provider === 'manual') return `${p.method ? METHOD[p.method] ?? p.method : 'Offline payment'} (recorded by our team)`;
  if (p.method) return METHOD[p.method] ?? p.method;
  return 'Online payment';
};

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
  doc.setCreator(snap.issuer.product);
  doc.setProducer(snap.issuer.name);
  doc.setCreationDate(new Date(snap.generatedAt));

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let logoImg: PDFImage | null = null;
  if (logo?.length) logoImg = await doc.embedPng(logo).catch(() => null);

  const page: PDFPage = doc.addPage(A4);
  const text = (s: string, x: number, y: number, size = 9, f: PDFFont = font, color = INK) =>
    page.drawText(pdfSafe(s), { x, y, size, font: f, color });
  const right = (s: string, xRight: number, y: number, size = 9, f: PDFFont = font, color = INK) =>
    text(s, xRight - f.widthOfTextAtSize(pdfSafe(s), size), y, size, f, color);

  // Watermark (unpaid).
  if (!paid) {
    page.drawText(snap.status === 'failed' ? 'FAILED' : 'UNPAID', {
      x: A4[0] / 2 - 190, y: A4[1] / 2 - 140,
      size: 110, font: bold, color: STATUS[snap.status].color, opacity: 0.07, rotate: degrees(35),
    });
  }

  // ── Accent bar ────────────────────────────────────────────────────
  page.drawRectangle({ x: 0, y: A4[1] - 5, width: A4[0], height: 5, color: ACCENT });

  // ── Header ────────────────────────────────────────────────────────
  let y = A4[1] - M;

  // Logo / product name on the left
  if (logoImg) {
    const s = Math.min(150 / logoImg.width, 28 / logoImg.height);
    page.drawImage(logoImg, { x: M, y: y - logoImg.height * s, width: logoImg.width * s, height: logoImg.height * s });
  } else {
    text(snap.issuer.product, M, y - 20, 20, bold, ACCENT);
  }

  // Invoice / Transaction Record label on the right
  right(paid ? 'INVOICE' : 'TRANSACTION RECORD', M + W, y - 14, 14, bold);
  right(`${paid ? 'Invoice No.' : 'Ref No.'} ${snap.receiptNo}`, M + W, y - 30, 8.5, bold, MUTED);
  right(`Date: ${receiptDate(snap.payment.paidAt ?? snap.payment.createdAt, false)}`, M + W, y - 42, 8.5, font, MUTED);

  // Status pill
  const st = STATUS[snap.status];
  const pillW = bold.widthOfTextAtSize(st.label, 8) + 16;
  page.drawRectangle({ x: M + W - pillW, y: y - 62, width: pillW, height: 15, color: st.color, opacity: 0.12, borderColor: st.color, borderWidth: 0.8 });
  text(st.label, M + W - pillW + 8, y - 57, 8, bold, st.color);

  // Parent company, then contact details
  let iy = y - 44;
  const parent = snap.issuer.name && snap.issuer.name !== snap.issuer.product ? snap.issuer.name : null;
  if (parent) {
    text('A product of ', M, iy, 9, font, MUTED);
    text(parent, M + font.widthOfTextAtSize('A product of ', 9), iy, 9, bold, INK);
    iy -= 13;
  }
  const contactParts = [snap.issuer.email, snap.issuer.phone].filter(Boolean).join('  |  ');
  if (contactParts) { text(contactParts, M, iy, 8.5, font, MUTED); iy -= 11; }
  if (snap.issuer.website) { text(snap.issuer.website, M, iy, 8.5, font, MUTED); iy -= 11; }

  y = Math.min(iy, y - 70) - 6;
  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 1, color: LINE });
  y -= 24;

  // ── Billed to / Payment details ───────────────────────────────────
  const colW = (W - 20) / 2;

  // Left: Billed to
  let leftY = y;
  text('BILLED TO', M, leftY, 7.5, bold, MUTED);
  leftY -= 14;
  const customerTitle = snap.customer.business || snap.customer.name || snap.customer.email;
  for (const l of wrap(customerTitle, bold, 10, colW - 10)) {
    text(l, M, leftY, 10, bold); leftY -= 13;
  }
  if (snap.customer.business && snap.customer.name) { text(snap.customer.name, M, leftY, 8.5, font, MUTED); leftY -= 11; }
  text(snap.customer.email, M, leftY, 8.5, font, MUTED); leftY -= 11;
  if (snap.customer.phone) { text(snap.customer.phone, M, leftY, 8.5, font, MUTED); leftY -= 11; }

  // Right: Payment details
  const rx = M + colW + 20;
  let rightY = y;
  text('PAYMENT DETAILS', rx, rightY, 7.5, bold, MUTED);
  rightY -= 14;

  const payRows: Array<[string, string]> = [
    ['Method', methodLabel(snap.payment)],
    ...(snap.payment.paymentId ? [[snap.payment.provider === 'manual' ? 'Reference' : 'Payment ID', snap.payment.paymentId] as [string, string]] : []),
    ...(snap.payment.orderId ? [['Order ID', snap.payment.orderId] as [string, string]] : []),
    [paid ? 'Paid on' : 'Started on', receiptDate(paid ? snap.payment.paidAt ?? snap.payment.createdAt : snap.payment.createdAt)],
  ];

  for (const [label, value] of payRows) {
    text(label, rx, rightY, 8, font, MUTED);
    text(value, rx + 76, rightY, 8.5, bold);
    rightY -= 12;
  }

  y = Math.min(leftY, rightY) - 20;
  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.6, color: LINE });
  y -= 16;

  // ── Line items ────────────────────────────────────────────────────
  // Table header
  text('DESCRIPTION', M, y, 7.5, bold, MUTED);
  text('PERIOD', M + W * 0.62, y, 7.5, bold, MUTED);
  right('AMOUNT', M + W, y, 7.5, bold, MUTED);
  y -= 10;
  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.6, color: LINE });
  y -= 16;

  // Single item row
  text(`${snap.item.planName} plan`, M, y, 10, bold);
  const descLines = wrap(snap.item.description, font, 8.5, W * 0.57);
  descLines.forEach((l, i) => text(l, M, y - 13 - i * 11, 8.5, font, MUTED));
  text('1 month', M + W * 0.62, y, 9);
  right(receiptMoney(snap.item.originalPaise, snap.item.currency), M + W, y, 10);
  y -= 13 + (descLines.length - 1) * 11 + 18;

  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.6, color: LINE });
  y -= 14;

  // Totals block (right-aligned)
  const totX = M + W * 0.58;
  if (snap.item.discountPaise > 0) {
    text('Subtotal', totX, y, 9, font, MUTED);
    right(receiptMoney(snap.item.originalPaise, snap.item.currency), M + W, y, 9, font, MUTED);
    y -= 13;
    const discLabel = snap.item.promoCode ? `Discount (${snap.item.promoCode})` : 'Discount';
    text(discLabel, totX, y, 9, font, MUTED);
    right(`- ${receiptMoney(snap.item.discountPaise, snap.item.currency)}`, M + W, y, 9, font, ACCENT);
    y -= 16;
    page.drawLine({ start: { x: totX, y }, end: { x: M + W, y }, thickness: 0.5, color: LINE });
    y -= 10;
  }

  text(paid ? 'Total paid' : 'Amount due', totX, y, 11, bold);
  right(receiptMoney(snap.item.amountPaise, snap.item.currency), M + W, y, 13, bold, paid ? ACCENT : INK);
  y -= 32;

  // Notice for unpaid
  if (!paid) {
    const msg =
      snap.status === 'failed'
        ? `Payment did not go through — no money was received.${snap.payment.failureReason ? ` Reason: ${snap.payment.failureReason}` : ''}`
        : 'Payment is in process. Checkout was started but not completed, so no money has been received yet.';
    const lines = wrap(msg, font, 8.5, W - 20);
    const h = 10 + lines.length * 11 + 10;
    page.drawRectangle({ x: M, y: y - h, width: W, height: h, color: rgb(1, 0.97, 0.93), borderColor: st.color, borderWidth: 0.5 });
    lines.forEach((l, i) => text(l, M + 10, y - 12 - i * 11, 8.5, font, INK));
    y -= h + 14;
  } else {
    text(
      `Thank you for choosing ${snap.issuer.product}. This invoice confirms payment was received in full.`,
      M, y, 9, font, MUTED,
    );
    y -= 20;
  }

  // ── Footer ────────────────────────────────────────────────────────
  const fy = M + 22;
  page.drawLine({ start: { x: M, y: fy + 14 }, end: { x: M + W, y: fy + 14 }, thickness: 0.5, color: LINE });
  text(`Computer-generated ${paid ? 'invoice' : 'record'} — no signature required.`, M, fy, 7.5, font, MUTED);
  const footerNote = [parent ? `${snap.issuer.product} is a product of ${parent}.` : null, snap.issuer.email ? `Billing questions: ${snap.issuer.email}` : null].filter(Boolean).join('  ');
  if (footerNote) text(footerNote, M, fy - 10, 7.5, font, MUTED);
  right(`Generated ${receiptDate(snap.generatedAt)}`, M + W, fy, 7, font, MUTED);
  right(snap.receiptNo, M + W, fy - 10, 7, bold, MUTED);

  return doc.save();
}
