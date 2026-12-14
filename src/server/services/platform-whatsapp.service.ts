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

import {
  createMessageTemplate,
  deleteMessageTemplate,
  listMessageTemplates,
  sendTemplateMessage,
  verifyPhoneNumber,
  type MetaPhoneInfo,
  type MetaTemplateComponentInput,
  type MetaTemplateListEntry,
} from '@/lib/whatsapp/meta-api';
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
  /**
   * The template was just submitted to Meta (see `createWelcomeTemplate`).
   * Sending checks its status first and clears this once Meta approves it.
   */
  awaitingApproval?: boolean;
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

async function requireCredentials() {
  const creds = await credentials();
  if (!creds) throw new ValidationError('Connect the WhatsApp number first.');
  return creds;
}

/** Every template on the platform WABA (up to 5 pages of 100). */
async function fetchAllTemplates(creds: { wabaId: string; accessToken: string }, name?: string): Promise<MetaTemplateListEntry[]> {
  const all: MetaTemplateListEntry[] = [];
  let after: string | undefined;
  for (let page = 0; page < 5; page++) {
    const res = await listMessageTemplates({ wabaId: creds.wabaId, accessToken: creds.accessToken, after, name }).catch((e: Error) => {
      throw new ValidationError(`Could not load templates from Meta: ${e.message}`);
    });
    all.push(...res.templates);
    if (!res.nextCursor) break;
    after = res.nextCursor;
  }
  return all;
}

export async function listWelcomeTemplates() {
  const all = await fetchAllTemplates(await requireCredentials());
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
  // The template submitted from here and still in Meta's review keeps its saved variables.
  const awaiting = Boolean(stored.welcome.awaitingApproval && body.templateName === stored.welcome.templateName && body.language === stored.welcome.language);
  if (awaiting) {
    slots = stored.welcome.slots;
  } else if (body.templateName && body.language) {
    // Read the template from Meta so the saved variables match what Meta expects.
    const match = (await listWelcomeTemplates()).find((t) => t.name === body.templateName && t.language === body.language);
    if (!match) throw new ValidationError('That template is not approved on this WhatsApp account (or was deleted). Refresh the list and pick it again.', { details: { field: 'templateName' } });
    if (match.unsupported) throw new ValidationError(`This template cannot be used for the welcome message. ${match.unsupported}`, { details: { field: 'templateName' } });
    slots = match.slots;
  }
  if (body.templateName && body.language) {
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
      awaitingApproval: awaiting,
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

// ── admin: template library (create and submit to Meta) ──────────────

const TEMPLATE_NAME_RE = /^[a-z0-9_]{1,512}$/;
const LANG_RE = /^[a-z]{2,3}(_[A-Z]{2})?$/;
const positional = (text: string) => [...text.matchAll(VAR_RE)].map((m) => m[1]);

const buttonSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('URL'), text: z.string().trim().min(1, 'Give the button a label.').max(25), url: z.string().trim().url('Enter a full link starting with https://').max(2000), example: z.string().trim().max(2000).optional().or(z.literal('')) }),
  z.object({ type: z.literal('QUICK_REPLY'), text: z.string().trim().min(1, 'Give the button a label.').max(25) }),
  z.object({ type: z.literal('PHONE_NUMBER'), text: z.string().trim().min(1, 'Give the button a label.').max(25), phone: z.string().trim().regex(/^\+\d{8,15}$/, 'Use a number with country code, e.g. +917745868073.') }),
]);

export const templateCreateSchema = z.object({
  name: z.string().trim().regex(TEMPLATE_NAME_RE, 'Use lowercase letters, digits and underscores, e.g. chatnexgen_welcome.'),
  language: z.string().trim().regex(LANG_RE, 'Pick a language.'),
  category: z.enum(['UTILITY', 'MARKETING']),
  headerText: z.string().trim().max(60, 'The header can be at most 60 characters.').optional().or(z.literal('')),
  headerExample: z.string().trim().max(60).optional().or(z.literal('')),
  body: z.string().trim().min(1, 'Write the message.').max(1024, 'The message can be at most 1,024 characters.'),
  /** Sample values for {{1}}, {{2}}, … in the body, in order. Meta needs them to review. */
  bodyExamples: z.array(z.string().trim().max(200)).max(20).default([]),
  footer: z.string().trim().max(60, 'The footer can be at most 60 characters.').optional().or(z.literal('')),
  buttons: z.array(buttonSchema).max(3, 'Use at most 3 buttons.').default([]),
});
export type TemplateCreateInput = z.input<typeof templateCreateSchema>;

const bad = (message: string, field: string) => new ValidationError(message, { details: { field } });

/** Checks a template against Meta's rules and builds its `components`. Throws ValidationError. */
export function buildTemplateComponents(input: z.output<typeof templateCreateSchema>): MetaTemplateComponentInput[] {
  const components: MetaTemplateComponentInput[] = [];

  if (input.headerText) {
    const vars = positional(input.headerText);
    if (vars.length > 1 || (vars.length === 1 && vars[0] !== '1')) throw bad('The header can have one variable, {{1}}.', 'headerText');
    if (vars.length && !input.headerExample) throw bad('Give a sample value for the header {{1}}.', 'headerExample');
    components.push({ type: 'HEADER', format: 'TEXT', text: input.headerText, ...(vars.length ? { example: { header_text: [input.headerExample] } } : {}) });
  }

  const body = input.body;
  const vars = positional(body);
  if (vars.some((v) => !/^\d+$/.test(v))) throw bad('Use numbered variables like {{1}}, {{2}}.', 'body');
  const unique = [...new Set(vars.map(Number))].sort((a, b) => a - b);
  if (unique.some((n, i) => n !== i + 1)) throw bad('Number the variables in order: {{1}}, {{2}}, {{3}}…', 'body');
  if (/^\s*\{\{/.test(body) || /\}\}\s*[.!?]?\s*$/.test(body)) throw bad("The message can't start or end with a variable. Add some words around it.", 'body');
  if (/\}\}\s*\{\{/.test(body)) throw bad('Put some words between two variables.', 'body');
  if (/\n{3,}/.test(body)) throw bad('Use at most one blank line in a row.', 'body');
  const examples = unique.map((_, i) => input.bodyExamples[i]?.trim() ?? '');
  if (examples.some((e) => !e)) throw bad('Give a sample value for every variable. Meta needs them to review the template.', 'bodyExamples');
  components.push({ type: 'BODY', text: body, ...(unique.length ? { example: { body_text: [examples] } } : {}) });

  if (input.footer) {
    if (varsIn(input.footer).length) throw bad("The footer can't contain variables.", 'footer');
    components.push({ type: 'FOOTER', text: input.footer });
  }

  if (input.buttons.length) {
    if (input.buttons.filter((b) => b.type === 'URL').length > 2) throw bad('Use at most 2 link buttons.', 'buttons');
    if (input.buttons.filter((b) => b.type === 'PHONE_NUMBER').length > 1) throw bad('Use at most 1 call button.', 'buttons');
    // Meta wants quick replies grouped together, before or after the call-to-action buttons.
    const ordered = [...input.buttons.filter((b) => b.type === 'QUICK_REPLY'), ...input.buttons.filter((b) => b.type !== 'QUICK_REPLY')];
    components.push({
      type: 'BUTTONS',
      buttons: ordered.map((b) => {
        if (b.type === 'QUICK_REPLY') return { type: 'QUICK_REPLY', text: b.text };
        if (b.type === 'PHONE_NUMBER') return { type: 'PHONE_NUMBER', text: b.text, phone_number: b.phone };
        const urlVars = positional(b.url);
        if (urlVars.length > 1 || (urlVars.length === 1 && (urlVars[0] !== '1' || !/\{\{\s*1\s*\}\}$/.test(b.url)))) throw bad('A link can have one variable, {{1}}, at the very end.', 'buttons');
        if (urlVars.length && !b.example) throw bad(`Give a full sample link for the "${b.text}" button.`, 'buttons');
        return { type: 'URL', text: b.text, url: b.url, ...(urlVars.length ? { example: [b.example!] } : {}) };
      }),
    });
  }
  return components;
}

type LibraryButton = { type: string; text: string | null; url: string | null; phone: string | null };

/** Every template on the platform number's WABA, any status, for the Templates section. */
export async function listPlatformTemplates() {
  const [creds, { welcome }] = await Promise.all([requireCredentials(), readStored()]);
  const all = await fetchAllTemplates(creds);
  return all
    .map((t) => {
      type RawButton = { type?: string; text?: string; url?: string; phone_number?: string };
      const comps = (t.components ?? []) as Array<Omit<MetaComponent, 'buttons'> & { buttons?: RawButton[] }>;
      const comp = (type: string) => comps.find((c) => (c.type ?? '').toUpperCase() === type);
      const buttons: LibraryButton[] = (comp('BUTTONS')?.buttons ?? []).map((b) => ({ type: b.type ?? '', text: b.text ?? null, url: b.url ?? null, phone: b.phone_number ?? null }));
      return {
        id: t.id,
        name: t.name,
        language: t.language,
        category: t.category,
        status: t.status,
        rejectedReason: t.rejected_reason && t.rejected_reason !== 'NONE' ? t.rejected_reason : null,
        header: comp('HEADER')?.text ?? null,
        headerFormat: comp('HEADER')?.format ?? null,
        body: comp('BODY')?.text ?? null,
        footer: comp('FOOTER')?.text ?? null,
        buttons,
        usedForWelcome: welcome.templateName === t.name && welcome.language === t.language,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.language.localeCompare(b.language));
}

/** Submits a new template to Meta for review. */
export async function createPlatformTemplate(input: z.input<typeof templateCreateSchema>, adminEmail: string) {
  const body = templateCreateSchema.parse(input);
  const components = buildTemplateComponents(body);
  const creds = await requireCredentials();
  const existing = await fetchAllTemplates(creds, body.name);
  if (existing.some((t) => t.name === body.name && t.language === body.language)) {
    throw bad(`A template called ${body.name} (${body.language}) already exists on this WhatsApp account. Pick another name.`, 'name');
  }
  try {
    const res = await createMessageTemplate({ wabaId: creds.wabaId, accessToken: creds.accessToken, name: body.name, language: body.language, category: body.category, components });
    log.info('platform template submitted', { by: adminEmail, name: body.name, language: body.language, status: res.status });
    return { id: res.id, name: body.name, language: body.language, status: res.status, category: res.category ?? body.category };
  } catch (e) {
    throw new ValidationError(`Meta did not accept the template: ${(e as Error).message}`);
  }
}

export const templateDeleteSchema = z.object({ name: z.string().trim().regex(TEMPLATE_NAME_RE) });

/** Deletes a template (every language) from the WABA. Refused while it is the welcome template. */
export async function deletePlatformTemplate(name: string, adminEmail: string) {
  const [creds, { welcome }] = await Promise.all([requireCredentials(), readStored()]);
  if (welcome.templateName === name) throw new ValidationError('This template is used for the welcome message. Pick another template there first, or switch the welcome message off and clear it.');
  try {
    await deleteMessageTemplate({ wabaId: creds.wabaId, accessToken: creds.accessToken, name });
  } catch (e) {
    throw new ValidationError(`Meta could not delete the template: ${(e as Error).message}`);
  }
  log.info('platform template deleted', { by: adminEmail, name });
  return { deleted: name };
}

// ── the ChatNexGen welcome template ──────────────────────────────────

export const WELCOME_TEMPLATE_NAME = 'chatnexgen_welcome';

/** Public https site for template links (Meta's reviewers open them). */
const templateSite = () => {
  const site = siteUrl();
  return /^https:\/\//.test(site) && !/localhost|127\.0\.0\.1/.test(site) ? site : 'https://chatnexgen.online';
};

/** The welcome template ChatNexGen sends to a new tenant owner: {{1}} first name, {{2}} business name. */
export function welcomeTemplatePreset(site = templateSite()): z.output<typeof templateCreateSchema> {
  return {
    name: WELCOME_TEMPLATE_NAME,
    language: 'en',
    category: 'UTILITY',
    headerText: 'Welcome to ChatNexGen',
    headerExample: '',
    body:
      'Hi {{1}}, welcome to ChatNexGen! Your workspace for {{2}} is ready.\n\n' +
      'Next steps:\n1. Connect your WhatsApp Business number\n2. Import your contacts\n3. Set up your automations and AI assistant\n\n' +
      'Need help getting started? Reply to this message and our team will help you.',
    bodyExamples: ['Asha', 'Sunrise Clinic'],
    footer: 'ChatNexGen by SAP DigiTech Solutions',
    buttons: [{ type: 'URL', text: 'Open dashboard', url: `${site}/dashboard`, example: '' }],
  };
}

/**
 * Creates the ChatNexGen welcome template on Meta (or reuses it if it already
 * exists) and makes it the welcome message: first name and business name are
 * mapped, and it switches on. Sending waits until Meta approves it.
 */
export async function createWelcomeTemplate(adminEmail: string) {
  const preset = welcomeTemplatePreset();
  const creds = await requireCredentials();
  const existing = (await fetchAllTemplates(creds, preset.name)).find((t) => t.name === preset.name && t.language === preset.language);
  let status = existing?.status ?? null;
  if (!existing) status = (await createPlatformTemplate(preset, adminEmail)).status;

  const stored = await readStored();
  const slots = templateSlots({ category: preset.category, components: buildTemplateComponents(preset) as unknown[] }).slots;
  await writeStored({
    connection: stored.connection,
    welcome: {
      ...stored.welcome,
      enabled: true,
      // A welcome configured before keeps its trigger; otherwise send once the account is activated.
      trigger: stored.welcome.templateName ? stored.welcome.trigger : 'activated',
      templateName: preset.name,
      language: preset.language,
      slots,
      mapping: { 'body:1': { source: 'first_name' }, 'body:2': { source: 'business_name' } },
      awaitingApproval: status !== 'APPROVED',
      updatedAt: new Date().toISOString(),
      updatedBy: adminEmail,
    },
  });
  log.info('welcome template linked', { by: adminEmail, status, created: !existing });
  return { name: preset.name, language: preset.language, status: status ?? 'PENDING', created: !existing };
}

// ── sending ──────────────────────────────────────────────────────────

/**
 * For a template submitted from here: is it approved yet? Clears
 * `awaitingApproval` once Meta approves, so later sends skip the check.
 */
async function approvalState(w: StoredWelcome, creds: { wabaId: string; accessToken: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!w.awaitingApproval || !w.templateName) return { ok: true };
  const match = (await fetchAllTemplates(creds, w.templateName)).find((t) => t.name === w.templateName && t.language === w.language);
  const status = match?.status ?? 'MISSING';
  if (status === 'APPROVED') {
    const latest = await readStored();
    if (latest.welcome.templateName === w.templateName) await writeStored({ ...latest, welcome: { ...latest.welcome, awaitingApproval: false } });
    return { ok: true };
  }
  if (status === 'MISSING') return { ok: false, error: `The template ${w.templateName} is no longer on the WhatsApp account.` };
  if (status === 'REJECTED') return { ok: false, error: `Meta rejected the template ${w.templateName}${match?.rejected_reason && match.rejected_reason !== 'NONE' ? ` (${match.rejected_reason})` : ''}.` };
  return { ok: false, error: `The template ${w.templateName} is waiting for Meta's approval (${status.toLowerCase()}).` };
}

async function sendWelcomeTo(to: string, recipient: WelcomeRecipient): Promise<{ ok: true } | { ok: false; error: string }> {
  const [stored, creds] = await Promise.all([readStored(), credentials()]);
  const w = stored.welcome;
  if (!creds) return { ok: false, error: 'The platform WhatsApp number is not connected (or its token cannot be read).' };
  if (!w.templateName || !w.language) return { ok: false, error: 'No welcome template is saved.' };
  try {
    const approved = await approvalState(w, creds);
    if (!approved.ok) return approved;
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
