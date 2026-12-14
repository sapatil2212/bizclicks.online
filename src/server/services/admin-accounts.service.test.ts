import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => {
  const tx = {
    user: { create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'user-1234-5678', ...data })) },
    tenant: { create: vi.fn(async (_args: { data: Record<string, unknown> }) => ({ id: 'tenant-1' })) },
    workspace: { create: vi.fn(async () => ({ id: 'ws-1' })) },
    role: { createMany: vi.fn(), findFirstOrThrow: vi.fn(async () => ({ id: 'role-owner' })) },
    workspaceMember: { create: vi.fn() },
    profile: { create: vi.fn() },
    tenantConfiguration: { create: vi.fn() },
    billingPayment: { create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'pay-1', ...data })) },
  };
  return { tx, user: { findUnique: vi.fn() }, $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)) };
});
const welcome = vi.hoisted(() => vi.fn());
const email = vi.hoisted(() => vi.fn(async () => undefined));

vi.mock('../kernel', async (orig) => ({ ...(await orig<typeof import('../kernel')>()), systemDb: db }));
vi.mock('@/lib/auth', () => ({ hashPassword: async (p: string) => `hash:${p}` }));
vi.mock('@/lib/email/smtp', () => ({ sendSystemEmail: email }));
vi.mock('./payment-receipt.service', () => ({ paymentReceiptPdf: async () => ({ bytes: new Uint8Array([1]), fileName: 'Invoice.pdf' }) }));
vi.mock('./platform-whatsapp.service', () => ({ sendPlatformWelcome: welcome }));

import { adminAccountSchema, createAccountByAdmin, istToday, paymentMethodValue } from './admin-accounts.service';

const inDays = (n: number) => new Date(Date.now() + 5.5 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
const BASE = {
  fullName: 'Asha Verma',
  email: 'Asha@Example.com',
  phoneNumber: '+91 98765 43210',
  businessType: 'Medical & Allied Health',
  password: 'secret-pass',
  plan: 'managed',
  expiresOn: inDays(90),
  payment: { amount: 1999, mode: 'cash' as const, reference: '', paidOn: istToday() },
  sendWelcome: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  db.user.findUnique.mockResolvedValue(null);
});

describe('createAccountByAdmin', () => {
  it('creates an active account until the chosen date and records the offline payment', async () => {
    const res = await createAccountByAdmin(BASE, 'admin@example.com');
    const user = db.tx.user.create.mock.calls[0][0].data;
    expect(user).toMatchObject({ email: 'asha@example.com', passwordHash: 'hash:secret-pass', isVerified: true, isEmailVerified: true, selectedPlan: 'managed' });
    expect((user.subscriptionExpiresAt as Date).toISOString()).toBe(new Date(`${BASE.expiresOn}T23:59:59+05:30`).toISOString());
    expect(db.tx.tenant.create.mock.calls[0][0].data).toMatchObject({ plan: 'managed', isActive: true });
    expect(db.tx.profile.create.mock.calls[0][0].data).toMatchObject({ businessType: 'Medical & Allied Health', phoneNumber: '+91 98765 43210' });
    expect(db.tx.billingPayment.create.mock.calls[0][0].data).toMatchObject({ provider: 'manual', status: 'paid', amountPaise: 199_900, method: 'cash', confirmedVia: 'manual', providerPaymentId: null });
    expect(res).toMatchObject({ userId: 'user-1234-5678', paymentId: 'pay-1' });
    expect(welcome).toHaveBeenCalledWith('user-1234-5678', 'activated');
  });

  it('records no payment for a complimentary account and can skip the welcome', async () => {
    const res = await createAccountByAdmin({ ...BASE, payment: { ...BASE.payment, amount: 0 }, sendWelcome: false }, 'a');
    expect(db.tx.billingPayment.create).not.toHaveBeenCalled();
    expect(res.paymentId).toBeNull();
    expect(welcome).not.toHaveBeenCalled();
    expect(email).not.toHaveBeenCalled();
  });

  it('refuses an email that is already registered', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'x' });
    await expect(createAccountByAdmin(BASE, 'a')).rejects.toMatchObject({ status: 409 });
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});

describe('adminAccountSchema', () => {
  const issues = (over: Record<string, unknown>) => adminAccountSchema.safeParse({ ...BASE, ...over }).error?.issues.map((i) => i.path.join('.')) ?? [];

  it('needs a future expiry, a past or today payment date and a mode when "other"', () => {
    expect(issues({ expiresOn: inDays(-1) })).toContain('expiresOn');
    expect(issues({ payment: { ...BASE.payment, paidOn: inDays(1) } })).toContain('payment.paidOn');
    expect(issues({ payment: { ...BASE.payment, mode: 'other', modeOther: '' } })).toContain('payment.modeOther');
    expect(issues({ payment: { ...BASE.payment, amount: 10.555 } })).toContain('payment.amount');
    expect(issues({ password: 'short' })).toContain('password');
    expect(issues({})).toEqual([]);
  });

  it('saves upi / cash / card as is and the typed mode for other', () => {
    expect(paymentMethodValue({ mode: 'upi' })).toBe('upi');
    expect(paymentMethodValue({ mode: 'other', modeOther: '  Bank transfer (NEFT) ' })).toBe('Bank transfer (NEFT)');
  });
});
