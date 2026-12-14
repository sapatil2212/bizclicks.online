/**
 * Super admin creates a tenant account by hand (Super Admin → Users & tenants
 * → Add user): the same details as /signup, plus the plan, the subscription
 * expiry date the admin picks and the payment collected offline (UPI, cash,
 * card or another mode).
 *
 * The account is created active and email-verified. A payment above ₹0 is
 * recorded as a `manual` BillingPayment, so it is listed under Super Admin →
 * Payments and on the tenant's /subscription with an invoice PDF.
 */

import { Prisma } from '@prisma/client';
import { z } from 'zod';

import { hashPassword } from '@/lib/auth';
import { planById, PLANS } from '@/lib/billing/plans';
import { sendSystemEmail } from '@/lib/email/smtp';
import { emailButton, emailDetails, emailDivider, emailHeading, emailLayout, emailSubtitle, emailText, emailTokens } from '@/lib/email/template';
import { ConflictError, getLogger, systemDb, ValidationError } from '../kernel';
import { paymentReceiptPdf } from './payment-receipt.service';
import { sendPlatformWelcome } from './platform-whatsapp.service';

const log = getLogger('admin-accounts');

/** Same roles as /api/auth/signup gives a new tenant. */
const SYSTEM_ROLES = [
  { name: 'owner', description: 'Full access to all features', permissions: ['*'] },
  { name: 'admin', description: 'Administrative access', permissions: ['inbox:*', 'contacts:*', 'broadcasts:*', 'automations:*', 'flows:*', 'pipelines:*', 'settings:*', 'members:manage', 'analytics:*', 'templates:*', 'healthcare:*'] },
  { name: 'manager', description: 'Team management access', permissions: ['inbox:*', 'contacts:*', 'broadcasts:*', 'automations:view', 'flows:view', 'pipelines:*', 'analytics:view', 'templates:*'] },
  { name: 'agent', description: 'Inbox and contact access', permissions: ['inbox:view', 'inbox:reply', 'contacts:view', 'contacts:edit', 'pipelines:view', 'templates:view'] },
  { name: 'doctor', description: 'Healthcare provider access', permissions: ['inbox:view', 'inbox:reply', 'contacts:view', 'healthcare:*', 'analytics:view'] },
  { name: 'receptionist', description: 'Front desk access', permissions: ['inbox:view', 'inbox:reply', 'contacts:*', 'healthcare:appointments', 'analytics:view'] },
];

export const PAYMENT_MODES = { upi: 'UPI', cash: 'Cash', card: 'Card', other: 'Other' } as const;
export type PaymentMode = keyof typeof PAYMENT_MODES;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PLAN_IDS = PLANS.map((p) => p.id) as [string, ...string[]];

/** Today's date in India, YYYY-MM-DD. */
export function istToday(now = new Date()): string {
  return new Date(now.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

export const adminAccountSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter the full name.').max(120),
    email: z.string().trim().toLowerCase().email('Enter a valid email.').max(191),
    phoneNumber: z.string().trim().min(8, 'Enter the mobile number.').max(25).regex(/^\+?[\d\s()-]{8,25}$/, 'Enter a valid mobile number.'),
    /** Category label, or "Other: …" from the signup category picker. */
    businessType: z.string().trim().min(2, 'Choose the business category.').max(120),
    password: z.string().min(8, 'Use at least 8 characters.').max(200),
    plan: z.enum(PLAN_IDS, { message: 'Choose a plan.' }),
    /** Last day of the subscription (inclusive, India time). */
    expiresOn: z.string().regex(DATE_RE, 'Pick the expiry date.'),
    payment: z.object({
      /** Amount collected in rupees; 0 = complimentary (no payment recorded). */
      amount: z.coerce.number().min(0, 'The amount cannot be negative.').max(10_000_000),
      mode: z.enum(['upi', 'cash', 'card', 'other']),
      modeOther: z.string().trim().max(30).optional().or(z.literal('')),
      reference: z.string().trim().max(64).optional().or(z.literal('')),
      paidOn: z.string().regex(DATE_RE, 'Pick the payment date.'),
    }),
    sendWelcome: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    const today = istToday();
    if (v.expiresOn < today) ctx.addIssue({ code: 'custom', path: ['expiresOn'], message: 'The expiry date cannot be in the past.' });
    if (v.payment.paidOn > today) ctx.addIssue({ code: 'custom', path: ['payment', 'paidOn'], message: 'The payment date cannot be in the future.' });
    if (v.payment.mode === 'other' && (v.payment.modeOther ?? '').length < 2) ctx.addIssue({ code: 'custom', path: ['payment', 'modeOther'], message: 'Specify the mode of payment.' });
    if (Math.abs(Math.round(v.payment.amount * 100) - v.payment.amount * 100) > 1e-6) {
      ctx.addIssue({ code: 'custom', path: ['payment', 'amount'], message: 'Use at most 2 decimals.' });
    }
  });
export type AdminAccountInput = z.input<typeof adminAccountSchema>;

/** What is saved in BillingPayment.method: upi / cash / card, or the mode typed for "other". */
export const paymentMethodValue = (p: { mode: PaymentMode; modeOther?: string }) => (p.mode === 'other' ? (p.modeOther ?? '').trim().slice(0, 30) : p.mode);

export async function createAccountByAdmin(input: AdminAccountInput, adminEmail: string) {
  const body = adminAccountSchema.parse(input);
  const plan = planById(body.plan)!;
  const subscriptionExpiresAt = new Date(`${body.expiresOn}T23:59:59+05:30`);
  const paidAt = body.payment.paidOn === istToday() ? new Date() : new Date(`${body.payment.paidOn}T12:00:00+05:30`);
  const amountPaise = Math.round(body.payment.amount * 100);

  if (await systemDb.user.findUnique({ where: { email: body.email }, select: { id: true } })) {
    throw new ConflictError('An account with this email already exists.', { details: { field: 'email' } });
  }
  const passwordHash = await hashPassword(body.password);

  let created: { userId: string; tenantId: string; paymentId: string | null };
  try {
    created = await systemDb.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: body.email, passwordHash, role: 'tenant_admin', isVerified: true, isEmailVerified: true, selectedPlan: plan.id, subscriptionExpiresAt },
      });
      const tenantName = `${body.fullName}'s Organization`;
      const slug = `${tenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${user.id.substring(0, 8)}`;
      const tenant = await tx.tenant.create({ data: { name: tenantName, slug, ownerUserId: user.id, plan: plan.id, isActive: true, settings: {} } });
      const workspace = await tx.workspace.create({ data: { tenantId: tenant.id, name: 'Default Workspace', slug: 'default', settings: {}, isDefault: true } });
      await tx.role.createMany({ data: SYSTEM_ROLES.map((r) => ({ tenantId: tenant.id, ...r, isSystem: true })) });
      const ownerRole = await tx.role.findFirstOrThrow({ where: { tenantId: tenant.id, name: 'owner' } });
      await tx.workspaceMember.create({ data: { workspaceId: workspace.id, userId: user.id, roleId: ownerRole.id, status: 'active' } });
      await tx.profile.create({
        data: { userId: user.id, tenantId: tenant.id, fullName: body.fullName, email: body.email, role: 'tenant_admin', businessType: body.businessType, phoneNumber: body.phoneNumber, betaFeatures: [] } as never,
      });
      await tx.tenantConfiguration.create({ data: { tenantId: tenant.id } });

      let paymentId: string | null = null;
      if (amountPaise > 0) {
        const payment = await tx.billingPayment.create({
          data: {
            userId: user.id,
            email: body.email,
            plan: plan.id,
            provider: 'manual',
            amountPaise,
            originalPaise: amountPaise,
            discountPaise: 0,
            status: 'paid',
            method: paymentMethodValue(body.payment),
            providerPaymentId: body.payment.reference || null,
            confirmedVia: 'manual',
            paidAt,
          },
        });
        paymentId = payment.id;
      }
      return { userId: user.id, tenantId: tenant.id, paymentId };
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      const target = String((e.meta as { target?: unknown } | undefined)?.target ?? '');
      if (/provider_?payment/i.test(target) || /providerPaymentId/.test(target)) throw new ValidationError('This payment reference is already recorded for another payment.', { details: { field: 'payment.reference' } });
      throw new ConflictError('An account with this email already exists.', { details: { field: 'email' } });
    }
    throw e;
  }

  log.info('account created by super admin', { by: adminEmail, userId: created.userId, plan: plan.id, expiresOn: body.expiresOn, amountPaise, mode: body.payment.mode });

  if (body.sendWelcome) {
    void sendWelcomeEmail({ ...body, planName: plan.name, until: subscriptionExpiresAt, paymentId: created.paymentId });
    // WhatsApp welcome from the ChatNexGen number, when set to "on activation".
    void sendPlatformWelcome(created.userId, 'activated');
  }
  return { userId: created.userId, tenantId: created.tenantId, paymentId: created.paymentId, subscriptionExpiresAt: subscriptionExpiresAt.toISOString() };
}

async function sendWelcomeEmail(a: { email: string; fullName: string; planName: string; until: Date; paymentId: string | null }) {
  try {
    const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://chatnexgen.online').replace(/\/$/, '');
    const until = a.until.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
    let attachments: Array<{ filename: string; content: Buffer; contentType: string }> | undefined;
    if (a.paymentId) {
      const pdf = await paymentReceiptPdf(a.paymentId).catch(() => null);
      if (pdf) attachments = [{ filename: pdf.fileName, content: Buffer.from(pdf.bytes), contentType: 'application/pdf' }];
    }
    await sendSystemEmail({
      to: a.email,
      subject: '🎉 Your ChatNexGen workspace is ready',
      text: `Hi ${a.fullName}, your ChatNexGen account is active on the ${a.planName} plan until ${until}. Log in at ${site}/login with this email and the password shared by our team.`,
      html: emailLayout({
        title: 'Your ChatNexGen account is ready',
        preview: `Active on ${a.planName} until ${until}.`,
        contentHtml:
          emailHeading('Your workspace is ready 🎉') +
          emailSubtitle(`Welcome to ChatNexGen, ${a.fullName}!`) +
          emailDivider() +
          emailText('Our team has set up your ChatNexGen account. Log in with this email address and the password we shared with you.') +
          emailDetails([
            { label: 'Login email', value: a.email },
            { label: 'Plan', value: a.planName, highlight: true },
            { label: 'Active until', value: until },
          ]) +
          (attachments ? emailText('Your payment invoice is attached.', { size: 12, color: emailTokens.muted }) : '') +
          emailButton(`${site}/login`, 'Log in to ChatNexGen'),
      }),
      attachments,
    });
  } catch (e) {
    log.warn('welcome email for admin-created account failed', { email: a.email, err: e });
  }
}
