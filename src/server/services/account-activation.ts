/**
 * Turns on a paid account: marks the user verified, starts or extends the
 * subscription by one month, activates the tenant on its plan, marks any
 * promo use as redeemed and sends the welcome email with invoice PDF attached.
 *
 * Shared by manual approval (super admin), Razorpay checkout and the Razorpay
 * webhook. Safe to call twice for the same payment: callers only activate once
 * per payment, and an already-active account is extended from its end date.
 */

import { sendSystemEmail } from '@/lib/email/smtp';
import { emailButton, emailDivider, emailHeading, emailLayout, emailSubtitle, emailText, emailTokens } from '@/lib/email/template';
import { getLogger, systemDb } from '../kernel';
import { sendPlatformWelcome } from './platform-whatsapp.service';
import { paymentReceiptPdf } from './payment-receipt.service';

const log = getLogger('account-activation');

export async function activateAccount(
  userId: string,
  opts: { plan?: string | null; reason: 'manual' | 'payment' | 'free'; paymentId?: string | null },
) {
  const user = await systemDb.user.findUnique({ where: { id: userId }, include: { profile: true, tenantsOwned: { select: { id: true } } } });
  if (!user) throw new Error('User not found.');

  const now = new Date();
  // An active subscription is extended from its end date, otherwise it starts today.
  const base = user.isVerified && user.subscriptionExpiresAt && user.subscriptionExpiresAt > now ? new Date(user.subscriptionExpiresAt) : now;
  const subscriptionExpiresAt = new Date(base);
  subscriptionExpiresAt.setMonth(subscriptionExpiresAt.getMonth() + 1);
  const plan = opts.plan || user.selectedPlan || 'starter';
  const firstActivation = !user.isVerified;

  await systemDb.user.update({ where: { id: userId }, data: { isVerified: true, subscriptionExpiresAt, selectedPlan: plan } });
  if (user.tenantsOwned[0]) await systemDb.tenant.update({ where: { id: user.tenantsOwned[0].id }, data: { plan, isActive: true } });

  // Manual (UPI) signups reserve the promo without a payment row; count them as used now.
  const pending = await systemDb.promoRedemption.findMany({ where: { userId, status: 'pending', paymentId: null }, select: { id: true, promoCodeId: true } });
  for (const r of pending) {
    const done = await systemDb.promoRedemption.updateMany({ where: { id: r.id, status: 'pending' }, data: { status: 'redeemed', redeemedAt: now } });
    if (done.count) await systemDb.promoCode.update({ where: { id: r.promoCodeId }, data: { timesRedeemed: { increment: 1 } } });
  }

  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://chatnexgen.online';
  const siteUrl = rawSiteUrl.replace(/\/$/, ''); // strip trailing slash
  const loginUrl = `${siteUrl}/login`;
  const fullName = user.profile?.fullName || 'Valued Partner';
  const until = subscriptionExpiresAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const intro =
    opts.reason === 'manual'
      ? 'Your payment has been confirmed and your 1-month subscription has started.'
      : opts.reason === 'free'
        ? 'Your promo code covered the full amount, so your 1-month subscription has started.'
        : firstActivation
          ? 'We received your payment and your 1-month subscription has started.'
          : 'We received your payment and your subscription has been extended by one month.';

  // Try to generate invoice PDF to attach to the email.
  let pdfAttachment: { filename: string; content: Buffer; contentType: string } | undefined;
  const billingPaymentId = opts.paymentId ?? (
    // Fall back to the most recent paid payment for this user if no ID was passed.
    (await systemDb.billingPayment.findFirst({
      where: { userId, status: 'paid' },
      orderBy: { paidAt: 'desc' },
      select: { id: true },
    }))?.id ?? null
  );
  if (billingPaymentId) {
    try {
      const { bytes, fileName } = await paymentReceiptPdf(billingPaymentId);
      pdfAttachment = { filename: fileName, content: Buffer.from(bytes), contentType: 'application/pdf' };
    } catch (e) {
      log.warn('could not generate invoice PDF for activation email', { userId, paymentId: billingPaymentId, err: e });
    }
  }

  sendSystemEmail({
    to: user.email,
    subject: firstActivation ? '🎉 Your ChatNexGen workspace is active' : '✅ ChatNexGen subscription renewed',
    text: `Hi ${fullName}, ${intro} Active until ${until}. Log in: ${loginUrl}`,
    html: emailLayout({
      title: firstActivation ? 'Your ChatNexGen account is active' : 'Your ChatNexGen subscription is renewed',
      preview: `Active until ${until}.`,
      contentHtml:
        emailHeading(firstActivation ? 'Account activated 🎉' : 'Subscription renewed ✅') +
        emailSubtitle(`Welcome to ChatNexGen, ${fullName}!`) +
        emailDivider() +
        emailText(`${intro} Your workspace is ready to use.`) +
        emailText(`Subscription active until <strong>${until}</strong>.`, { size: 12, color: emailTokens.muted }) +
        (pdfAttachment ? emailText('Your invoice is attached to this email.', { size: 12, color: emailTokens.muted }) : '') +
        emailButton(loginUrl, 'Log in to dashboard'),
    }),
    attachments: pdfAttachment ? [pdfAttachment] : undefined,
  }).catch((e: unknown) => log.warn('activation email failed', { userId, err: e }));

  // Welcome message from ChatNexGen's own WhatsApp number, when set to "on activation".
  if (firstActivation) void sendPlatformWelcome(userId, 'activated');

  log.info('account activated', { userId, plan, reason: opts.reason, until: subscriptionExpiresAt.toISOString() });
  return { subscriptionExpiresAt, plan, firstActivation };
}
