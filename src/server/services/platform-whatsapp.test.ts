import { describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ value: null as unknown }));

vi.mock('../kernel', () => ({
  systemDb: { cmsSetting: { findUnique: async () => (db.value === null ? null : { value: db.value }) } },
  getLogger: () => ({ warn: () => {}, info: () => {}, error: () => {}, debug: () => {} }),
  ValidationError: class extends Error {},
}));
vi.mock('../site-origin', () => ({ publicSiteUrl: () => 'https://chatnexgen.online' }));
// Reversible stand-in for AES-GCM, so stored values can be read back in tests.
vi.mock('@/lib/whatsapp/encryption', () => ({
  encrypt: (v: string) => `enc:${v}`,
  decrypt: (v: string) => {
    if (!v.startsWith('enc:')) throw new Error('bad ciphertext');
    return v.slice(4);
  },
}));

import {
  buildComponents,
  connectionSaveSchema,
  generateVerifyToken,
  platformWebhookSecrets,
  templateSlots,
  toWhatsappRecipient,
  type WelcomeRecipient,
} from './platform-whatsapp.service';

const recipient: WelcomeRecipient = { fullName: 'Asha  Verma', businessName: 'Sunrise Clinic', email: 'asha@example.com', phone: '+91 98765 43210', plan: 'growth' };

describe('toWhatsappRecipient', () => {
  it('adds the default country code to a bare 10-digit number', () => {
    expect(toWhatsappRecipient('98765 43210', '91')).toBe('919876543210');
    expect(toWhatsappRecipient('098765 43210', '91')).toBe('919876543210');
  });

  it('keeps a number typed with + or 00', () => {
    expect(toWhatsappRecipient('+91 98765-43210', '91')).toBe('919876543210');
    expect(toWhatsappRecipient('+1 415 555 0100', '91')).toBe('14155550100');
    expect(toWhatsappRecipient('0044 7700 900123', '91')).toBe('447700900123');
  });

  it('rejects numbers that cannot be a mobile number', () => {
    expect(toWhatsappRecipient('', '91')).toBeNull();
    expect(toWhatsappRecipient(null, '91')).toBeNull();
    expect(toWhatsappRecipient('12345', '91')).toBeNull();
  });
});

describe('templateSlots', () => {
  it('finds header, body and URL button variables', () => {
    const { slots, unsupported } = templateSlots({
      category: 'UTILITY',
      components: [
        { type: 'HEADER', format: 'TEXT', text: 'Hi {{1}}' },
        { type: 'BODY', text: 'Welcome {{1}} from {{2}}. Again {{1}}.' },
        { type: 'BUTTONS', buttons: [{ type: 'QUICK_REPLY' }, { type: 'URL', url: 'https://chatnexgen.online/{{1}}' }] },
      ],
    });
    expect(unsupported).toBeNull();
    expect(slots.map((s) => s.key)).toEqual(['header:1', 'body:1', 'body:2', 'button:1:1']);
  });

  it('supports named variables', () => {
    const { slots } = templateSlots({ category: 'MARKETING', components: [{ type: 'BODY', text: 'Hi {{first_name}}' }] });
    expect(slots).toEqual([{ key: 'body:first_name', part: 'body', name: 'first_name' }]);
  });

  it('refuses media headers and authentication templates', () => {
    expect(templateSlots({ category: 'UTILITY', components: [{ type: 'HEADER', format: 'IMAGE' }] }).unsupported).toMatch(/image header/);
    expect(templateSlots({ category: 'AUTHENTICATION', components: [] }).unsupported).toMatch(/one-time codes/);
  });
});

describe('buildComponents', () => {
  it('fills positional variables in order from the signup', () => {
    const out = buildComponents(
      [
        { key: 'body:2', part: 'body', name: '2' },
        { key: 'body:1', part: 'body', name: '1' },
        { key: 'button:0:1', part: 'button', name: '1', buttonIndex: 0 },
      ],
      { 'body:1': { source: 'first_name' }, 'body:2': { source: 'business_name' }, 'button:0:1': { source: 'static', text: 'welcome' } },
      recipient,
      'https://chatnexgen.online',
    );
    expect(out).toEqual([
      { type: 'body', parameters: [{ type: 'text', text: 'Asha' }, { type: 'text', text: 'Sunrise Clinic' }] },
      { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: 'welcome' }] },
    ]);
  });

  it('names named parameters and never sends an empty value', () => {
    const out = buildComponents(
      [{ key: 'body:biz', part: 'body', name: 'biz' }, { key: 'body:link', part: 'body', name: 'link' }],
      { 'body:biz': { source: 'business_name' }, 'body:link': { source: 'dashboard_url' } },
      { ...recipient, businessName: '  ' },
      'https://chatnexgen.online',
    );
    expect(out).toEqual([
      { type: 'body', parameters: [{ type: 'text', parameter_name: 'biz', text: 'your business' }, { type: 'text', parameter_name: 'link', text: 'https://chatnexgen.online/dashboard' }] },
    ]);
  });
});

describe('connection form: app secret and verify token', () => {
  const base = { phoneNumberId: '1517933074728369', wabaId: '28367259532946945', accessToken: '' };

  it('keeps the saved secret when the field is empty or still masked', () => {
    expect(connectionSaveSchema.parse({ ...base, appSecret: '' }).appSecret).toBe('');
    expect(connectionSaveSchema.safeParse({ ...base, appSecret: '••••••••••••••••••••••••••••••••' }).success).toBe(true);
    expect(connectionSaveSchema.safeParse(base).success).toBe(true);
  });

  it('accepts a Meta app secret and rejects anything else', () => {
    expect(connectionSaveSchema.safeParse({ ...base, appSecret: '0123456789abcdef0123456789abcdef' }).success).toBe(true);
    expect(connectionSaveSchema.safeParse({ ...base, appSecret: 'not a secret!' }).success).toBe(false);
  });

  it('accepts a verify token without spaces, or blank to keep / generate one', () => {
    expect(connectionSaveSchema.safeParse({ ...base, verifyToken: 'TestApp' }).success).toBe(true);
    expect(connectionSaveSchema.safeParse({ ...base, verifyToken: '' }).success).toBe(true);
    expect(connectionSaveSchema.safeParse({ ...base, verifyToken: 'two words' }).success).toBe(false);
    expect(connectionSaveSchema.safeParse({ ...base, verifyToken: 'abc' }).success).toBe(false);
  });

  it('generates verify tokens Meta accepts, different each time', () => {
    const a = generateVerifyToken();
    expect(a).toMatch(/^chatnexgen-[A-Za-z0-9_-]{12}$/);
    expect(connectionSaveSchema.safeParse({ ...base, verifyToken: a }).success).toBe(true);
    expect(generateVerifyToken()).not.toBe(a);
  });
});

describe('platformWebhookSecrets', () => {
  it('is null when the platform number is not connected', async () => {
    db.value = null;
    expect(await platformWebhookSecrets()).toBeNull();
  });

  it('returns the ids, verify token and app secret for the webhook', async () => {
    db.value = { connection: { phoneNumberId: '151', wabaId: '283', accessTokenEnc: 'enc:t', appSecretEnc: 'enc:s3cret', verifyTokenEnc: 'enc:TestApp' } };
    expect(await platformWebhookSecrets()).toEqual({ phoneNumberId: '151', wabaId: '283', verifyToken: 'TestApp', appSecret: 's3cret' });
  });

  it('treats a missing or unreadable secret as none (the webhook then uses META_APP_SECRET)', async () => {
    db.value = { connection: { phoneNumberId: '151', wabaId: '283', accessTokenEnc: 'enc:t', appSecretEnc: 'garbled', verifyTokenEnc: null } };
    expect(await platformWebhookSecrets()).toEqual({ phoneNumberId: '151', wabaId: '283', verifyToken: null, appSecret: null });
  });
});
