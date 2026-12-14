import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  billingPayment: { findFirst: vi.fn(), findMany: vi.fn() },
  cmsSetting: { findMany: vi.fn() },
}));

vi.mock('../kernel', () => ({
  getLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
  NotFoundError: class NotFoundError extends Error {},
  systemDb: db,
}));
vi.mock('../site-origin', () => ({ publicSiteUrl: () => 'https://chatnexgen.online' }));

import { myPayments, paymentReceiptPdf, pdfResponse, receiptSnapshot } from './payment-receipt.service';

const PAYMENT = {
  id: '1a2b3c4d-0000-4000-8000-000000000000',
  userId: 'owner-1',
  email: 'owner@example.com',
  plan: 'starter',
  provider: 'razorpay',
  amountPaise: 1_000,
  originalPaise: 1_000,
  discountPaise: 0,
  currency: 'INR',
  providerOrderId: 'order_1',
  providerPaymentId: 'pay_1',
  status: 'paid',
  method: 'upi',
  failureReason: null,
  confirmedVia: 'checkout',
  paidAt: new Date('2026-12-14T06:00:00Z'),
  createdAt: new Date('2026-12-14T05:58:00Z'),
  promoCode: null,
  user: { profile: { fullName: 'Owner', businessName: 'Clinic', phoneNumber: '+91 90000 00000' }, tenantsOwned: [] },
};

beforeEach(() => {
  vi.clearAllMocks();
  db.cmsSetting.findMany.mockResolvedValue([{ key: 'footer_details', value: { companyName: 'Something Else' } }, { key: 'contact_info', value: { address: 'Pune, India', supportEmail: 'billing@example.com' } }]);
});

describe('receiptSnapshot', () => {
  it('limits a tenant lookup to their own payment', async () => {
    db.billingPayment.findFirst.mockResolvedValue(PAYMENT);
    await receiptSnapshot(PAYMENT.id, { ownerUserId: 'owner-1' });
    expect(db.billingPayment.findFirst.mock.calls[0][0].where).toEqual({ id: PAYMENT.id, userId: 'owner-1' });
  });

  it("answers not found for another account's payment", async () => {
    db.billingPayment.findFirst.mockResolvedValue(null);
    await expect(paymentReceiptPdf(PAYMENT.id, { ownerUserId: 'someone-else' })).rejects.toThrow();
  });

  it('names ChatNexGen with its parent company SAP DigiTech Solutions and uses the CMS email', async () => {
    db.billingPayment.findFirst.mockResolvedValue(PAYMENT);
    const snap = await receiptSnapshot(PAYMENT.id);
    // ChatNexGen is the brand; SAP DigiTech Solutions is named as its parent company.
    expect(snap.issuer).toMatchObject({ name: 'SAP DigiTech Solutions', product: 'ChatNexGen', email: 'billing@example.com' });
    expect(snap.customer).toMatchObject({ name: 'Owner', business: 'Clinic', email: 'owner@example.com' });
    expect(snap.receiptNo).toBe('CNX-20261214-1A2B3C4D');
  });
});

describe('myPayments', () => {
  it("lists only the signed-in account's payments and hides failure text on non-failed rows", async () => {
    db.billingPayment.findMany.mockResolvedValue([{ ...PAYMENT, status: 'created', failureReason: 'stale' }]);
    const res = await myPayments('owner-1');
    expect(db.billingPayment.findMany.mock.calls[0][0].where).toEqual({ userId: 'owner-1' });
    expect(res.items[0]).toMatchObject({ invoiceNo: 'CNX-20261214-1A2B3C4D', status: 'created', failureReason: null, planName: 'Self-Managed' });
  });
});

describe('pdfResponse', () => {
  it('shows inline by default and downloads with ?download=1', () => {
    const file = { bytes: new Uint8Array([37, 80, 68, 70]), fileName: 'Invoice-CNX 1.pdf' };
    expect(pdfResponse(new Request('https://x.test/a'), file).headers.get('content-disposition')).toBe('inline; filename="Invoice-CNX_1.pdf"');
    expect(pdfResponse(new Request('https://x.test/a?download=1'), file).headers.get('content-disposition')).toMatch(/^attachment/);
  });
});
