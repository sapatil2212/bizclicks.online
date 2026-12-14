import { PDFDocument } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../kernel', () => ({ getLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }), NotFoundError: class extends Error {}, systemDb: {} }));
vi.mock('../site-origin', () => ({ publicSiteUrl: () => 'https://chatnexgen.online' }));

import { methodLabel, receiptDate, receiptMoney, renderPaymentReceiptPdf, type ReceiptSnapshot } from './payment-receipt-pdf';
import { receiptNumber } from './payment-receipt.service';

const snap = (over: Partial<ReceiptSnapshot> = {}): ReceiptSnapshot => ({
  receiptNo: 'CNX-20261214-1A2B3C4D',
  status: 'paid',
  generatedAt: '2026-12-14T06:00:00.000Z',
  issuer: { name: 'SAP DigiTech Solutions', product: 'ChatNexGen', address: 'Pune, Maharashtra, India', email: 'billing@example.com', phone: null, website: 'chatnexgen.online' },
  customer: { name: 'Test Owner', business: 'Test Clinic', email: 'owner@example.com', phone: '+91 90000 00000' },
  item: { planName: 'Starter', description: 'ChatNexGen Starter plan subscription (WhatsApp CRM SaaS), billed monthly.', originalPaise: 99_900, discountPaise: 10_000, promoCode: 'WELCOME10', amountPaise: 89_900, currency: 'INR' },
  payment: { provider: 'razorpay', method: 'upi', paymentId: 'pay_TEST123', orderId: 'order_TEST123', createdAt: '2026-12-14T05:58:00.000Z', paidAt: '2026-12-14T06:00:00.000Z', confirmedVia: 'checkout', failureReason: null },
  ...over,
});

describe('payment receipt PDF', () => {
  it('renders a one-page receipt issued by SAP DigiTech Solutions', async () => {
    const bytes = await renderPaymentReceiptPdf(snap());
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe('%PDF-');
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toBe('Payment Receipt CNX-20261214-1A2B3C4D');
    expect(doc.getAuthor()).toBe('SAP DigiTech Solutions');
  });

  it('renders failed and unfinished payments as transaction records', async () => {
    for (const status of ['failed', 'created'] as const) {
      const doc = await PDFDocument.load(await renderPaymentReceiptPdf(snap({ status, payment: { ...snap().payment, paidAt: null, failureReason: status === 'failed' ? 'Card declined — try another card' : null } })));
      expect(doc.getTitle()).toBe('Transaction Record CNX-20261214-1A2B3C4D');
      expect(doc.getPageCount()).toBe(1);
    }
  });

  it('survives a long description, no customer name and a bad logo', async () => {
    const long = snap({ customer: { email: 'x@example.com' }, item: { ...snap().item, description: 'word '.repeat(80), discountPaise: 0, promoCode: null } });
    const doc = await PDFDocument.load(await renderPaymentReceiptPdf(long, new Uint8Array([1, 2, 3])));
    expect(doc.getPageCount()).toBe(1);
  });

  it('formats money, dates and methods', () => {
    expect(receiptMoney(199_900)).toBe('Rs. 1,999.00');
    expect(receiptMoney(100)).toBe('Rs. 1.00');
    expect(receiptDate('2026-12-14T06:00:00.000Z')).toMatch(/14 Dec 2026, 11:30 AM IST/i);
    expect(receiptDate(null)).toBe('-');
    expect(methodLabel({ ...snap().payment, method: 'upi' })).toBe('UPI');
    expect(methodLabel({ ...snap().payment, provider: 'free', method: null })).toMatch(/Promo/);
  });
});

describe('receiptNumber', () => {
  it('uses the IST date of payment and the payment id', () => {
    const id = '1a2b3c4d-0000-4000-8000-000000000000';
    // 20:00 UTC on 13 Dec is 01:30 IST on 14 Dec.
    expect(receiptNumber({ id, paidAt: new Date('2026-12-13T20:00:00Z'), createdAt: new Date('2026-12-13T19:00:00Z') })).toBe('CNX-20261214-1A2B3C4D');
    expect(receiptNumber({ id, paidAt: null, createdAt: new Date('2026-12-13T10:00:00Z') })).toBe('CNX-20261213-1A2B3C4D');
  });
});
