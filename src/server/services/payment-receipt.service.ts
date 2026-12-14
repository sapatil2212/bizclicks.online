/**
 * Payment invoices: one PDF per BillingPayment, issued by SAP DigiTech
 * Solutions (the company that owns and operates ChatNexGen). Super admin can
 * open any of them; a tenant only their own (`ownerUserId`).
 *
 * Company contact details come from Super Admin → CMS settings
 * (footer_details.companyName, contact_info.*), with the same defaults the
 * CMS uses. The receipt number is derived from the payment, so the same
 * payment always gets the same number and no extra column is needed.
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { planById } from '@/lib/billing/plans';
import { getLogger, NotFoundError, systemDb } from '../kernel';
import { publicSiteUrl } from '../site-origin';
import { renderPaymentReceiptPdf, type ReceiptSnapshot } from './payment-receipt-pdf';

const log = getLogger('payment-receipt');

export const ISSUER_NAME = 'SAP DigiTech Solutions';
export const PRODUCT_NAME = 'ChatNexGen';
const DEFAULT_CONTACT = { supportEmail: 'chatnexgen@gmail.com', phone: '', address: 'Pune, Maharashtra, India' };

/** CNX-20261214-1A2B3C4D: IST date of payment (or start) + first 8 of the payment id. */
export function receiptNumber(p: { id: string; paidAt: Date | null; createdAt: Date }): string {
  const d = new Date((p.paidAt ?? p.createdAt).getTime() + 5.5 * 3_600_000); // IST
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `CNX-${ymd}-${p.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

async function issuer(): Promise<ReceiptSnapshot['issuer']> {
  const rows = await systemDb.cmsSetting.findMany({ where: { key: { in: ['footer_details', 'contact_info'] } } }).catch((e: unknown) => {
    log.warn('could not read company settings, using defaults', { err: e });
    return [];
  });
  const footer = (rows.find((r) => r.key === 'footer_details')?.value ?? {}) as Record<string, unknown>;
  const contact = (rows.find((r) => r.key === 'contact_info')?.value ?? {}) as Record<string, unknown>;
  const companyName = str(footer.companyName);
  return {
    // The receipt always names SAP DigiTech Solutions as the issuer.
    name: companyName && /sap\s*digitech/i.test(companyName) ? companyName : ISSUER_NAME,
    product: PRODUCT_NAME,
    address: str(contact.address) ?? DEFAULT_CONTACT.address,
    email: str(contact.supportEmail) ?? DEFAULT_CONTACT.supportEmail,
    phone: str(contact.phone),
    website: (publicSiteUrl() || 'https://chatnexgen.online').replace(/^https?:\/\//, ''),
  };
}

let logoCache: Uint8Array | null | undefined;
async function logo(): Promise<Uint8Array | null> {
  if (logoCache !== undefined) return logoCache;
  try {
    logoCache = new Uint8Array(await readFile(path.join(process.cwd(), 'public', 'images', 'logo', 'chatnexgen-logo-light.png')));
  } catch {
    logoCache = null; // the PDF falls back to a text heading
  }
  return logoCache;
}

export async function receiptSnapshot(paymentId: string, opts: { ownerUserId?: string; now?: Date } = {}): Promise<ReceiptSnapshot> {
  const now = opts.now ?? new Date();
  // findFirst so a tenant's lookup can be limited to their own payments.
  const p = await systemDb.billingPayment.findFirst({
    where: { id: paymentId, ...(opts.ownerUserId ? { userId: opts.ownerUserId } : {}) },
    include: {
      promoCode: { select: { code: true } },
      user: { select: { profile: { select: { fullName: true, businessName: true, phoneNumber: true } }, tenantsOwned: { select: { name: true }, take: 1 } } },
    },
  });
  if (!p) throw new NotFoundError('Payment');
  const plan = planById(p.plan);
  const profile = p.user?.profile;
  return {
    receiptNo: receiptNumber(p),
    status: p.status === 'paid' ? 'paid' : p.status === 'failed' ? 'failed' : 'created',
    generatedAt: now.toISOString(),
    issuer: await issuer(),
    customer: {
      name: profile?.fullName ?? null,
      business: profile?.businessName || p.user?.tenantsOwned[0]?.name || null,
      email: p.email,
      phone: profile?.phoneNumber ?? null,
    },
    item: {
      planName: plan?.name ?? p.plan,
      description: `${PRODUCT_NAME} ${plan?.name ?? p.plan} plan subscription (WhatsApp CRM SaaS), billed monthly.`,
      originalPaise: p.originalPaise,
      discountPaise: p.discountPaise,
      promoCode: p.promoCode?.code ?? null,
      amountPaise: p.amountPaise,
      currency: p.currency,
    },
    payment: {
      provider: p.provider,
      method: p.method,
      paymentId: p.providerPaymentId,
      orderId: p.providerOrderId,
      createdAt: p.createdAt.toISOString(),
      paidAt: p.paidAt?.toISOString() ?? null,
      confirmedVia: p.confirmedVia,
      failureReason: p.failureReason,
    },
  };
}

/** The invoice PDF and a file name for it. Pass `ownerUserId` for a tenant's own request. */
export async function paymentReceiptPdf(paymentId: string, opts: { ownerUserId?: string } = {}) {
  const snap = await receiptSnapshot(paymentId, opts);
  const bytes = await renderPaymentReceiptPdf(snap, await logo());
  return { bytes, fileName: `${snap.status === 'paid' ? 'Invoice' : 'Transaction'}-${snap.receiptNo}.pdf` };
}

/** PDF response, shown in the browser unless `?download=1`. */
export function pdfResponse(request: Request, file: { bytes: Uint8Array; fileName: string }) {
  const inline = new URL(request.url).searchParams.get('download') !== '1';
  return new Response(Buffer.from(file.bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${file.fileName.replace(/[^\w.-]/g, '_')}"`,
    },
  });
}

/** The signed-in account's own payments, newest first (for /subscription). */
export async function myPayments(userId: string) {
  const rows = await systemDb.billingPayment.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { promoCode: { select: { code: true } } },
  });
  return {
    items: rows.map((p) => ({
      id: p.id,
      invoiceNo: receiptNumber(p),
      plan: p.plan,
      planName: planById(p.plan)?.name ?? p.plan,
      provider: p.provider,
      amountPaise: p.amountPaise,
      originalPaise: p.originalPaise,
      discountPaise: p.discountPaise,
      promoCode: p.promoCode?.code ?? null,
      status: p.status,
      method: p.method,
      paymentId: p.providerPaymentId,
      orderId: p.providerOrderId,
      failureReason: p.status === 'failed' ? p.failureReason : null,
      paidAt: p.paidAt?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}
