/**
 * ChatNexGen's own WhatsApp number (Super Admin → Integrations → WhatsApp).
 *
 * Tenants connect their numbers under /connections (WhatsappConfig, one row
 * per tenant). This is the platform's number, connected the same way
 * (Phone Number ID + WABA ID + permanent token, checked with Meta before it is
 * saved) and stored in CmsSetting with the token encrypted (ENCRYPTION_KEY,
 * AES-256-GCM), like the Razorpay keys.
 *
 * It sends the welcome message to a tenant owner's mobile number when the
 * tenant registers (email OTP verified) or, if chosen, when the account is
 * first activated. Business-initiated messages need an approved template, so
 * the super admin picks one from the WABA and maps each {{variable}} to a
 * signup field or fixed text.
 *
 * Webhook: like a tenant connection it has a verify token (Meta's subscribe
 * handshake on /api/whatsapp/webhook) and an optional Meta app secret, used to
 * check the signature of webhooks for this number. Both are stored encrypted.
 *
 * Sending never throws: a failed WhatsApp message must not break signup.
 */

import { randomBytes } from 'node:crypto';
import { z } from 'zod';

import { listMessageTemplates, sendTemplateMessage, verifyPhoneNumber, type MetaPhoneInfo, type MetaTemplateListEntry } from '@/lib/whatsapp/meta-api';
import { decrypt, encrypt } from '@/lib/whatsapp/encryption';
import { getLogger, systemDb, ValidationError } from '../kernel';
import { publicSiteUrl } from '../site-origin';

const log = getLogger('platform-whatsapp');
const SETTING_KEY = 'platform_whatsapp';
const LOG_KEY = 'platform_whatsapp_log';
const LOG_LIMIT = 25;

// ── stored shape ─────────────────────────────────────────────────────

export type WelcomeTrigger = 'registered' | 'activated';

export const WELCOME_SOURCES = {
  first_name: 'First name',
  full_name: 'Full name',
  business_name: 'Business name',
  email: 'Email',
  phone: 'Mobile number',
  plan: 'Plan',
  dashboard_url: 'Dashboard link',
  login_url: 'Login link',
  site_url: 'Website link',
  static: 'Fixed text',
} as const;
export type WelcomeSource = keyof typeof WELCOME_SOURCES;

/** One {{variable}} in a template. `key` is unique within the template. */
export interface TemplateSlot {
  key: string;
  part: 'header' | 'body' | 'button';
  /** "1", "2" (positional) or "first_name" (named). */
  name: string;
  /** Index of the URL button, for part = button. */
  buttonIndex?: number;
}

interface StoredConnection {
  phoneNumberId: string;
  wabaId: string;
  accessTokenEnc: string;
  /** Meta app secret (webhook signatures); optional. */
  appSecretEnc?: string | null;
  /** Webhook verify token; always set once connected. */
  verifyTokenEnc?: string | null;
  displayPhone: string | null;
  verifiedName: string | null;
  connectedAt: string;
  updatedBy: string;
}

interface StoredWelcome {
  enabled: boolean;
  trigger: WelcomeTrigger;
  templateName: string | null;
  language: string | null;
  slots: TemplateSlot[];
  mapping: Record<string, { source: WelcomeSource; text?: string }>;
  /** Added to 10-digit numbers typed without a country code. */
  defaultCountryCode: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

interface Stored {
  connection: StoredConnection | null;
  welcome: StoredWelcome;
}

export interface SendLogEntry {
  at: string;
  kind: 'welcome' | 'test';
  trigger?: WelcomeTrigger;
  to: string;
  email?: string;
  ok: boolean;
  error?: string;
}

const DEFAULT_WELCOME: StoredWelcome = {
  enabled: false,
  trigger: 'registered',
  templateName: null,
  language: null,
  slots: [],
  mapping: {},
  defaultCountryCode: '91',
  updatedAt: null,
  updatedBy: null,
};

async function readStored(): Promise<Stored> {
  const row = await systemDb.cmsSetting.findUnique({ where: { key: SETTING_KEY } });
  const v = (row?.value ?? {}) as Partial<Stored>;
  return { connection: v.connection ?? null, welcome: { ...DEFAULT_WELCOME, ...(v.welcome ?? {}) } };
}

async function writeStored(next: Stored) {
  await systemDb.cmsSetting.upsert({ where: { key: SETTING_KEY }, create: { key: SETTING_KEY, value: next as never }, update: { value: next as never } });
}

function openToken(enc: string | null | undefined, what = 'token'): string | null {
  if (!enc) return null;
  try {
    return decrypt(enc);
  } catch (e) {
    log.error(`stored platform WhatsApp ${what} could not be decrypted (ENCRYPTION_KEY changed?)`, { err: e });
    return null;
  }
}

/** A verify token for Meta's webhook handshake when the admin leaves it blank. */
export const generateVerifyToken = () => `chatnexgen-${randomBytes(9).toString('base64url')}`;

const webhookUrl = () => `${siteUrl()}/api/whatsapp/webhook`;

/**
 * What the shared webhook needs to accept events for the platform number:
 * its ids, verify token and app secret (null when not connected). Never throws.
 */
export async function platformWebhookSecrets(): Promise<{ phoneNumberId: string; wabaId: string; verifyToken: string | null; appSecret: string | null } | null> {
  try {
    const { connection: c } = await readStored();
    if (!c) return null;
    return { phoneNumberId: c.phoneNumberId, wabaId: c.wabaId, verifyToken: openToken(c.verifyTokenEnc, 'verify token'), appSecret: openToken(c.appSecretEnc, 'app secret') };
  } catch (e) {
    log.warn('could not read the platform WhatsApp webhook settings', { err: e });
    return null;
  }
}

const encryptionReady = () => Boolean(process.env.ENCRYPTION_KEY && /^[0-9a-f]{64}$/i.test(process.env.ENCRYPTION_KEY));

async function credentials(): Promise<{ phoneNumberId: string; wabaId: string; accessToken: string } | null> {
  const { connection } = await readStored();
  const accessToken = openToken(connection?.accessTokenEnc);
  return connection && accessToken ? { phoneNumberId: connection.phoneNumberId, wabaId: connection.wabaId, accessToken } : null;
}

// ── helpers (exported for tests) ─────────────────────────────────────

const VAR_RE = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;
const varsIn = (text: unknown) => (typeof text === 'string' ? [...new Set([...text.matchAll(VAR_RE)].map((m) => m[1]))] : []);

interface MetaComponent {
  type?: string;
  format?: string;
  text?: string;
  buttons?: Array<{ type?: string; url?: string }>;
}

/**
 * The variables a template needs, or why it cannot be sent from here.
 * Text headers, body and URL buttons are supported; media headers,
 * one-time-password and flow buttons are not.
 */
export function templateSlots(t: Pick<MetaTemplateListEntry, 'category' | 'components'>): { slots: TemplateSlot[]; unsupported: string | null } {
  if (t.category === 'AUTHENTICATION') return { slots: [], unsupported: 'Authentication templates are for one-time codes.' };
  const slots: TemplateSlot[] = [];
  for (const c of (t.components ?? []) as MetaComponent[]) {
    const type = (c.type ?? '').toUpperCase();
    if (type === 'HEADER') {
      if (c.format && c.format.toUpperCase() !== 'TEXT') return { slots: [], unsupported: `Has a ${c.format.toLowerCase()} header.` };
      for (const name of varsIn(c.text)) slots.push({ key: `header:${name}`, part: 'header', name });
    } else if (type === 'BODY') {
      for (const name of varsIn(c.text)) slots.push({ key: `body:${name}`, part: 'body', name });
    } else if (type === 'BUTTONS') {
      for (const [i, b] of (c.buttons ?? []).entries()) {
        const bt = (b.type ?? '').toUpperCase();
        if (bt === 'URL') for (const name of varsIn(b.url)) slots.push({ key: `button:${i}:${name}`, part: 'button', name, buttonIndex: i });
        else if (bt === 'OTP' || bt === 'COPY_CODE' || bt === 'FLOW' || bt === 'CATALOG' || bt === 'MPM') return { slots: [], unsupported: `Has a ${bt.toLowerCase().replace('_', ' ')} button.` };
      }
    }
  }
  return { slots, unsupported: null };
}

/**
 * Digits for Meta's `to`, adding the default country code to a bare
 * 10-digit number; null when it is not a plausible mobile number.
 */
export function toWhatsappRecipient(raw: string | null | undefined, defaultCountryCode: string): string | null {
  const trimmed = (raw ?? '').trim();
  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;
  if (trimmed.startsWith('00')) digits = digits.slice(2);
  else if (!trimmed.startsWith('+')) {
    digits = digits.replace(/^0+/, '');
    const cc = defaultCountryCode.replace(/\D/g, '');
    if (digits.length === 10 && cc) digits = `${cc}${digits}`;
  }
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

const maskNumber = (digits: string) => (digits.length <= 4 ? digits : `+${digits.slice(0, Math.max(0, digits.length - 10))} ••••••${digits.slice(-4)}`.replace('+ ', '+'));

export interface WelcomeRecipient {
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  plan: string;
}

/** Meta rejects empty parameters and ones with newlines, tabs or long runs of spaces. */
const clean = (v: string, fallback: string) => v.replace(/\s+/g, ' ').trim().slice(0, 900) || fallback;

function valueFor(source: WelcomeSource, text: string | undefined, r: WelcomeRecipient, site: string): string {
  const first = r.fullName.trim().split(/\s+/)[0] ?? '';
  switch (source) {
    case 'first_name': return clean(first, 'there');
    case 'full_name': return clean(r.fullName, 'there');
    case 'business_name': return clean(r.businessName, 'your business');
    case 'email': return clean(r.email, '-');
    case 'phone': return clean(r.phone, '-');
    case 'plan': return clean(r.plan.charAt(0).toUpperCase() + r.plan.slice(1), 'Starter');
    case 'dashboard_url': return `${site}/dashboard`;
    case 'login_url': return `${site}/login`;
    case 'site_url': return site;
    case 'static': return clean(text ?? '', '-');
  }
}

/** Meta `components` for the template, filled from the recipient. */
export function buildComponents(slots: TemplateSlot[], mapping: StoredWelcome['mapping'], r: WelcomeRecipient, site: string): unknown[] {
  const param = (s: TemplateSlot) => {
    const m = mapping[s.key] ?? { source: 'static' as const, text: '' };
    const text = valueFor(m.source, m.text, r, site);
    return /^\d+$/.test(s.name) || s.part === 'button' ? { type: 'text', text } : { type: 'text', parameter_name: s.name, text };
  };
  const ordered = (part: TemplateSlot['part']) =>
    slots.filter((s) => s.part === part).sort((a, b) => (/^\d+$/.test(a.name) && /^\d+$/.test(b.name) ? Number(a.name) - Number(b.name) : 0));
  const out: unknown[] = [];
  const header = ordered('header');
  if (header.length) out.push({ type: 'header', parameters: header.map(param) });
  const body = ordered('body');
  if (body.length) out.push({ type: 'body', parameters: body.map(param) });
  const buttons = new Map<number, TemplateSlot[]>();
  for (const s of ordered('button')) buttons.set(s.buttonIndex ?? 0, [...(buttons.get(s.buttonIndex ?? 0) ?? []), s]);
  for (const [index, list] of buttons) out.push({ type: 'button', sub_type: 'url', index: String(index), parameters: list.map(param) });
  return out;
}

const siteUrl = () => (publicSiteUrl() || process.env.NEXT_PUBLIC_SITE_URL || 'https://chatnexgen.online').replace(/\/$/, '');

async function appendLog(entry: SendLogEntry) {
  try {
    const row = await systemDb.cmsSetting.findUnique({ where: { key: LOG_KEY } });
    const entries = [entry, ...(((row?.value as { entries?: SendLogEntry[] } | null)?.entries ?? []))].slice(0, LOG_LIMIT);
    await systemDb.cmsSetting.upsert({ where: { key: LOG_KEY }, create: { key: LOG_KEY, value: { entries } as never }, update: { value: { entries } as never } });
  } catch (e) {
    log.warn('could not write platform WhatsApp send log', { err: e });
  }
}

async function readLog(): Promise<SendLogEntry[]> {
  const row = await systemDb.cmsSetting.findUnique({ where: { key: LOG_KEY } }).catch(() => null);
  return ((row?.value as { entries?: SendLogEntry[] } | null)?.entries ?? []);
}

// ── admin: status ────────────────────────────────────────────────────

export async function platformWhatsappStatus() {
  const [stored, recent] = await Promise.all([readStored(), readLog()]);
  const c = stored.connection;
  let health: { ok: boolean; message: string; phone?: MetaPhoneInfo } | null = null;
  if (c) {
    const token = openToken(c.accessTokenEnc);
    if (!token) health = { ok: false, message: 'The saved access token cannot be read (ENCRYPTION_KEY changed). Enter the token again and save.' };
    else {
      try {
        const phone = await verifyPhoneNumber({ phoneNumberId: c.phoneNumberId, accessToken: token });
        health = { ok: true, message: 'Connected', phone };
      } catch (e) {
        health = { ok: false, message: `Meta rejected the credentials: ${(e as Error).message}` };
      }
    }
  }
  return {
    connection: c
      ? {
          phoneNumberId: c.phoneNumberId,
          wabaId: c.wabaId,
          displayPhone: health?.phone?.display_phone_number ?? c.displayPhone,
          verifiedName: health?.phone?.verified_name ?? c.verifiedName,
          qualityRating: health?.phone?.quality_rating ?? null,
          connectedAt: c.connectedAt,
          updatedBy: c.updatedBy,
          hasAppSecret: Boolean(c.appSecretEnc),
          // Shown like on a tenant's connection page: it has to be pasted into Meta.
          verifyToken: openToken(c.verifyTokenEnc, 'verify token'),
        }
      : null,
    webhookUrl: webhookUrl(),
    health: health ? { ok: health.ok, message: health.message } : null,
    welcome: stored.welcome,
    sources: WELCOME_SOURCES,
    encryptionReady: encryptionReady(),
    recent,
  };
}

// ── admin: connection ────────────────────────────────────────────────

const MASKED = '••••••••••••••••';
const isMasked = (v: string | undefined) => !v || /^•+$/.test(v);

export const connectionSaveSchema = z.object({
  phoneNumberId: z.string().trim().regex(/^\d{6,25}$/, 'The Phone Number ID is a long number from Meta → WhatsApp → API Setup.'),
  wabaId: z.string().trim().regex(/^\d{6,25}$/, 'The WhatsApp Business Account ID is a long number from Meta → WhatsApp → API Setup.'),
  /** Empty or masked = keep the saved token. */
  accessToken: z.string().trim().max(1000).optional().or(z.literal('')),
  /** Empty or masked = keep the saved secret. */
  appSecret: z
    .string()
    .trim()
    .max(200)
    .refine((v) => isMasked(v) || /^[A-Za-z0-9]{16,128}$/.test(v), 'The app secret is the letters-and-digits value from Meta → App settings → Basic → App secret.')
    .optional()
    .or(z.literal('')),
  /** Empty = keep the saved one (or generate one on first connect). */
  verifyToken: z
    .string()
    .trim()
    .max(100)
    .refine((v) => v === '' || /^[A-Za-z0-9._~-]{6,100}$/.test(v), 'Use 6–100 letters, digits, dots, dashes or underscores (no spaces).')
    .optional(),
});

export async function saveConnection(body: z.infer<typeof connectionSaveSchema>, adminEmail: string) {
  if (!encryptionReady()) throw new ValidationError('ENCRYPTION_KEY (64 hex characters) must be set on the server before the token can be saved.');
  const stored = await readStored();
  const typed = body.accessToken && body.accessToken !== MASKED ? body.accessToken : '';
  const accessToken = typed || openToken(stored.connection?.accessTokenEnc);
  if (!accessToken) throw new ValidationError('Paste the permanent access token.', { details: { field: 'accessToken' } });
  const appSecretEnc = isMasked(body.appSecret) ? (stored.connection?.appSecretEnc ?? null) : encrypt(body.appSecret!);
  const verifyToken = body.verifyToken || openToken(stored.connection?.verifyTokenEnc, 'verify token') || generateVerifyToken();

  let phone: MetaPhoneInfo;
  try {
    phone = await verifyPhoneNumber({ phoneNumberId: body.phoneNumberId, accessToken });
  } catch (e) {
    throw new ValidationError(`Meta rejected these credentials: ${(e as Error).message}`);
  }
  // The WABA id is needed to list templates; check it belongs to the token too.
  try {
    await listMessageTemplates({ wabaId: body.wabaId, accessToken, limit: 1 });
  } catch (e) {
    throw new ValidationError(`Meta could not open this WhatsApp Business Account ID: ${(e as Error).message}`, { details: { field: 'wabaId' } });
  }

  const sameNumber = stored.connection?.phoneNumberId === body.phoneNumberId && stored.connection?.wabaId === body.wabaId;
  await writeStored({
    connection: {
      phoneNumberId: body.phoneNumberId,
      wabaId: body.wabaId,
      accessTokenEnc: encrypt(accessToken),
      appSecretEnc,
      verifyTokenEnc: encrypt(verifyToken),
      displayPhone: phone.display_phone_number ?? null,
      verifiedName: phone.verified_name ?? null,
      connectedAt: new Date().toISOString(),
      updatedBy: adminEmail,
    },
    // Templates belong to the WABA: a different account means picking the template again.
    welcome: sameNumber ? stored.welcome : { ...stored.welcome, enabled: false, templateName: null, language: null, slots: [], mapping: {} },
  });
  log.info('platform WhatsApp connected', { by: adminEmail, phoneNumberId: body.phoneNumberId });
  return platformWhatsappStatus();
}

export async function removeConnection(adminEmail: string) {
  const stored = await readStored();
  await writeStored({ connection: null, welcome: { ...stored.welcome, enabled: false } });
  log.info('platform WhatsApp disconnected', { by: adminEmail });
  return platformWhatsappStatus();
}

// ── admin: templates ─────────────────────────────────────────────────

export async function listWelcomeTemplates() {
  const creds = await credentials();
  if (!creds) throw new ValidationError('Connect the WhatsApp number first.');
  const all: MetaTemplateListEntry[] = [];
  let after: string | undefined;
  for (let page = 0; page < 5; page++) {
    const res = await listMessageTemplates({ wabaId: creds.wabaId, accessToken: creds.accessToken, after }).catch((e: Error) => {
      throw new ValidationError(`Could not load templates from Meta: ${e.message}`);
    });
    all.push(...res.templates);
    if (!res.nextCursor) break;
    after = res.nextCursor;
  }
  return all
    .filter((t) => t.status === 'APPROVED')
    .map((t) => {
      const { slots, unsupported } = templateSlots(t);
      const comps = (t.components ?? []) as MetaComponent[];
      const text = (type: string) => comps.find((c) => (c.type ?? '').toUpperCase() === type)?.text ?? null;
      const buttons = comps.find((c) => (c.type ?? '').toUpperCase() === 'BUTTONS')?.buttons ?? [];
      return { name: t.name, language: t.language, category: t.category, header: text('HEADER'), body: text('BODY'), footer: text('FOOTER'), buttons: buttons.map((b) => ({ type: b.type ?? '', url: b.url ?? null })), slots, unsupported };
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.language.localeCompare(b.language));
}

// ── admin: welcome settings ──────────────────────────────────────────

const sourceEnum = z.enum(Object.keys(WELCOME_SOURCES) as [WelcomeSource, ...WelcomeSource[]]);

export const welcomeSaveSchema = z.object({
  enabled: z.boolean(),
  trigger: z.enum(['registered', 'activated']),
  templateName: z.string().trim().max(512).nullable(),
  language: z.string().trim().max(20).nullable(),
  mapping: z.record(z.string().max(80), z.object({ source: sourceEnum, text: z.string().max(500).optional() })).default({}),
  defaultCountryCode: z.string().trim().regex(/^\+?\d{1,4}$/, 'Use a country code such as 91.'),
});

export async function saveWelcome(body: z.infer<typeof welcomeSaveSchema>, adminEmail: string) {
  const stored = await readStored();
  if (body.enabled && !stored.connection) throw new ValidationError('Connect the WhatsApp number before switching the welcome message on.');
  if (body.enabled && (!body.templateName || !body.language)) throw new ValidationError('Pick an approved template before switching this on.', { details: { field: 'templateName' } });

  let slots: TemplateSlot[] = [];
  if (body.templateName && body.language) {
    // Read the template from Meta so the saved variables match what Meta expects.
    const match = (await listWelcomeTemplates()).find((t) => t.name === body.templateName && t.language === body.language);
    if (!match) throw new ValidationError('That template is not approved on this WhatsApp account (or was deleted). Refresh the list and pick it again.', { details: { field: 'templateName' } });
    if (match.unsupported) throw new ValidationError(`This template cannot be used for the welcome message. ${match.unsupported}`, { details: { field: 'templateName' } });
    slots = match.slots;
    for (const s of slots) {
      const m = body.mapping[s.key];
      if (!m) throw new ValidationError(`Choose a value for {{${s.name}}}.`, { details: { field: `mapping.${s.key}` } });
      if (m.source === 'static' && !m.text?.trim()) throw new ValidationError(`Type the fixed text for {{${s.name}}}.`, { details: { field: `mapping.${s.key}` } });
    }
  }
  const keys = new Set(slots.map((s) => s.key));
  const mapping = Object.fromEntries(Object.entries(body.mapping).filter(([k]) => keys.has(k)));

  await writeStored({
    connection: stored.connection,
    welcome: {
      enabled: body.enabled,
      trigger: body.trigger,
      templateName: body.templateName,
      language: body.language,
      slots,
      mapping,
      defaultCountryCode: body.defaultCountryCode.replace(/\D/g, ''),
      updatedAt: new Date().toISOString(),
      updatedBy: adminEmail,
    },
  });
  log.info('platform welcome message saved', { by: adminEmail, enabled: body.enabled, trigger: body.trigger, template: body.templateName });
  return platformWhatsappStatus();
}

// ── sending ──────────────────────────────────────────────────────────

async function sendWelcomeTo(to: string, recipient: WelcomeRecipient): Promise<{ ok: true } | { ok: false; error: string }> {
  const [stored, creds] = await Promise.all([readStored(), credentials()]);
  const w = stored.welcome;
  if (!creds) return { ok: false, error: 'The platform WhatsApp number is not connected (or its token cannot be read).' };
  if (!w.templateName || !w.language) return { ok: false, error: 'No welcome template is saved.' };
  try {
    await sendTemplateMessage({
      phoneNumberId: creds.phoneNumberId,
      accessToken: creds.accessToken,
      to,
      templateName: w.templateName,
      language: w.language,
      components: buildComponents(w.slots, w.mapping, recipient, siteUrl()),
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export const testSendSchema = z.object({ to: z.string().trim().min(6).max(25) });

/** Sends the saved welcome template to a number of the admin's choice, with sample values. */
export async function sendTestWelcome(body: z.infer<typeof testSendSchema>, adminEmail: string) {
  const { welcome } = await readStored();
  const to = toWhatsappRecipient(body.to, welcome.defaultCountryCode);
  if (!to) throw new ValidationError('Enter a mobile number with country code, e.g. +91 98765 43210.', { details: { field: 'to' } });
  const sample: WelcomeRecipient = { fullName: 'Asha Verma', businessName: 'Sunrise Clinic', email: adminEmail, phone: `+${to}`, plan: 'starter' };
  const res = await sendWelcomeTo(to, sample);
  await appendLog({ at: new Date().toISOString(), kind: 'test', to: maskNumber(to), email: adminEmail, ok: res.ok, error: res.ok ? undefined : res.error });
  if (!res.ok) return { ok: false, message: `Meta refused the message: ${res.error}` };
  return { ok: true, message: `Test sent to ${maskNumber(to)}. It should arrive within a few seconds.` };
}

/**
 * Sends the welcome message for a new tenant when the saved trigger matches.
 * Fire and forget: never throws, and logs the outcome for the admin page.
 */
export async function sendPlatformWelcome(userId: string, trigger: WelcomeTrigger): Promise<void> {
  try {
    const { welcome, connection } = await readStored();
    if (!welcome.enabled || welcome.trigger !== trigger || !connection) return;

    const user = await systemDb.user.findUnique({ where: { id: userId }, include: { profile: true } });
    if (!user) return;
    const profile = user.profile as { fullName?: string | null; businessName?: string | null; phoneNumber?: string | null } | null;
    const to = toWhatsappRecipient(profile?.phoneNumber, welcome.defaultCountryCode);
    if (!to) {
      await appendLog({ at: new Date().toISOString(), kind: 'welcome', trigger, to: profile?.phoneNumber ? 'invalid number' : 'no number', email: user.email, ok: false, error: 'The account has no usable mobile number.' });
      return;
    }
    const res = await sendWelcomeTo(to, {
      fullName: profile?.fullName ?? '',
      businessName: profile?.businessName ?? '',
      email: user.email,
      phone: profile?.phoneNumber ?? '',
      plan: user.selectedPlan ?? 'starter',
    });
    await appendLog({ at: new Date().toISOString(), kind: 'welcome', trigger, to: maskNumber(to), email: user.email, ok: res.ok, error: res.ok ? undefined : res.error });
    if (res.ok) log.info('welcome WhatsApp sent', { userId, trigger });
    else log.warn('welcome WhatsApp failed', { userId, trigger, error: res.error });
  } catch (e) {
    log.error('welcome WhatsApp crashed', { userId, trigger, err: e });
  }
}
