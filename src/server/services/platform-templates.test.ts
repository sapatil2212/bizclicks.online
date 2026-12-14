import { beforeEach, describe, expect, it, vi } from 'vitest';

// In-memory CmsSetting rows.
const store = vi.hoisted(() => new Map<string, unknown>());
const meta = vi.hoisted(() => ({
  listMessageTemplates: vi.fn(),
  createMessageTemplate: vi.fn(),
  deleteMessageTemplate: vi.fn(),
  sendTemplateMessage: vi.fn(),
  verifyPhoneNumber: vi.fn(),
}));

vi.mock('../kernel', () => ({
  systemDb: {
    cmsSetting: {
      findUnique: async ({ where }: { where: { key: string } }) => (store.has(where.key) ? { value: store.get(where.key) } : null),
      upsert: async ({ where, create }: { where: { key: string }; create: { value: unknown } }) => {
        store.set(where.key, create.value);
      },
    },
    user: {
      findUnique: async () => ({ id: 'u1', email: 'owner@example.com', selectedPlan: 'starter', profile: { fullName: 'Asha Verma', businessName: 'Sunrise Clinic', phoneNumber: '98765 43210' } }),
    },
  },
  getLogger: () => ({ warn: () => {}, info: () => {}, error: () => {}, debug: () => {} }),
  ValidationError: class ValidationError extends Error {
    details?: unknown;
    constructor(message: string, opts?: { details?: unknown }) {
      super(message);
      this.details = opts?.details;
    }
  },
}));
vi.mock('../site-origin', () => ({ publicSiteUrl: () => 'https://chatnexgen.online' }));
vi.mock('@/lib/whatsapp/encryption', () => ({ encrypt: (v: string) => `enc:${v}`, decrypt: (v: string) => v.replace(/^enc:/, '') }));
vi.mock('@/lib/whatsapp/meta-api', () => meta);

import {
  buildTemplateComponents,
  createPlatformTemplate,
  createWelcomeTemplate,
  deletePlatformTemplate,
  sendPlatformWelcome,
  templateCreateSchema,
  templateSlots,
  WELCOME_TEMPLATE_NAME,
  welcomeTemplatePreset,
} from './platform-whatsapp.service';

const CONNECTION = { phoneNumberId: '1234567', wabaId: '7654321', accessTokenEnc: 'enc:token', displayPhone: null, verifiedName: null, connectedAt: '2026-12-01T00:00:00Z', updatedBy: 'admin' };
const build = (over: Record<string, unknown>) => buildTemplateComponents(templateCreateSchema.parse({ name: 'x', language: 'en', category: 'UTILITY', body: 'Hello there', ...over }));
const welcomeState = () => (store.get('platform_whatsapp') as { welcome: Record<string, unknown> }).welcome;

beforeEach(() => {
  vi.clearAllMocks();
  store.clear();
  store.set('platform_whatsapp', { connection: CONNECTION, welcome: {} });
  meta.listMessageTemplates.mockResolvedValue({ templates: [], nextCursor: null });
  meta.createMessageTemplate.mockResolvedValue({ id: 'tpl_1', status: 'PENDING' });
  meta.sendTemplateMessage.mockResolvedValue({ messages: [{ id: 'wamid.1' }] });
});

describe('buildTemplateComponents', () => {
  it('builds header, body with samples, footer and buttons the way Meta expects', () => {
    const c = build({
      headerText: 'Hi {{1}}',
      headerExample: 'Asha',
      body: 'Hello {{1}}, your workspace for {{2}} is ready.',
      bodyExamples: ['Asha', 'Sunrise Clinic'],
      footer: 'ChatNexGen',
      buttons: [
        { type: 'URL', text: 'Open', url: 'https://chatnexgen.online/dashboard' },
        { type: 'QUICK_REPLY', text: 'Help' },
      ],
    });
    expect(c[0]).toEqual({ type: 'HEADER', format: 'TEXT', text: 'Hi {{1}}', example: { header_text: ['Asha'] } });
    expect(c[1]).toEqual({ type: 'BODY', text: 'Hello {{1}}, your workspace for {{2}} is ready.', example: { body_text: [['Asha', 'Sunrise Clinic']] } });
    expect(c[2]).toEqual({ type: 'FOOTER', text: 'ChatNexGen' });
    // Quick replies are grouped first.
    expect(c[3]).toEqual({ type: 'BUTTONS', buttons: [{ type: 'QUICK_REPLY', text: 'Help' }, { type: 'URL', text: 'Open', url: 'https://chatnexgen.online/dashboard' }] });
  });

  it("enforces Meta's variable rules", () => {
    expect(() => build({ body: '{{1}} welcome', bodyExamples: ['a'] })).toThrow(/start or end/);
    expect(() => build({ body: 'Welcome {{1}}', bodyExamples: ['a'] })).toThrow(/start or end/);
    expect(() => build({ body: 'Hi {{1}}{{2}} there', bodyExamples: ['a', 'b'] })).toThrow(/between two variables/);
    expect(() => build({ body: 'Hi {{2}} there', bodyExamples: ['a', 'b'] })).toThrow(/in order/);
    expect(() => build({ body: 'Hi {{name}} there' })).toThrow(/numbered/);
    expect(() => build({ body: 'Hi {{1}} there', bodyExamples: [] })).toThrow(/sample value/);
    expect(() => build({ footer: 'Bye {{1}}' })).toThrow(/footer/);
    expect(() => build({ headerText: 'Hi {{1}}' })).toThrow(/header \{\{1\}\}/);
    expect(() => build({ buttons: [{ type: 'URL', text: 'Go', url: 'https://x.test/{{1}}/a' }] })).toThrow(/very end/);
    expect(() => build({ buttons: [{ type: 'URL', text: 'Go', url: 'https://x.test/{{1}}' }] })).toThrow(/sample link/);
  });
});

describe('the ChatNexGen welcome template', () => {
  it('is a valid template with first name and business name variables', () => {
    const preset = welcomeTemplatePreset('https://chatnexgen.online');
    const components = buildTemplateComponents(preset);
    expect(preset).toMatchObject({ name: WELCOME_TEMPLATE_NAME, language: 'en', category: 'UTILITY' });
    expect(components.find((c) => c.type === 'FOOTER')?.text).toMatch(/SAP DigiTech Solutions/);
    expect(templateSlots({ category: 'UTILITY', components }).slots.map((s) => s.key)).toEqual(['body:1', 'body:2']);
  });

  it('is submitted to Meta and linked to the welcome message, waiting for approval', async () => {
    const res = await createWelcomeTemplate('admin@example.com');
    expect(res).toMatchObject({ name: WELCOME_TEMPLATE_NAME, status: 'PENDING', created: true });
    expect(meta.createMessageTemplate).toHaveBeenCalledWith(expect.objectContaining({ wabaId: '7654321', name: WELCOME_TEMPLATE_NAME, category: 'UTILITY' }));
    expect(welcomeState()).toMatchObject({
      enabled: true,
      trigger: 'activated',
      templateName: WELCOME_TEMPLATE_NAME,
      awaitingApproval: true,
      mapping: { 'body:1': { source: 'first_name' }, 'body:2': { source: 'business_name' } },
    });
  });

  it('reuses the template when it already exists on Meta', async () => {
    meta.listMessageTemplates.mockResolvedValue({ templates: [{ id: 't', name: WELCOME_TEMPLATE_NAME, language: 'en', status: 'APPROVED', category: 'UTILITY' }], nextCursor: null });
    const res = await createWelcomeTemplate('admin@example.com');
    expect(res).toMatchObject({ status: 'APPROVED', created: false });
    expect(meta.createMessageTemplate).not.toHaveBeenCalled();
    expect(welcomeState().awaitingApproval).toBe(false);
  });
});

describe('sending while the template is in review', () => {
  it('skips the send until Meta approves, then sends and stops checking', async () => {
    await createWelcomeTemplate('admin@example.com');
    meta.listMessageTemplates.mockResolvedValue({ templates: [{ id: 't', name: WELCOME_TEMPLATE_NAME, language: 'en', status: 'PENDING', category: 'UTILITY' }], nextCursor: null });
    await sendPlatformWelcome('u1', 'activated');
    expect(meta.sendTemplateMessage).not.toHaveBeenCalled();
    const log = store.get('platform_whatsapp_log') as { entries: Array<{ ok: boolean; error?: string }> };
    expect(log.entries[0]).toMatchObject({ ok: false, error: expect.stringMatching(/waiting for Meta's approval/) });

    meta.listMessageTemplates.mockResolvedValue({ templates: [{ id: 't', name: WELCOME_TEMPLATE_NAME, language: 'en', status: 'APPROVED', category: 'UTILITY' }], nextCursor: null });
    await sendPlatformWelcome('u1', 'activated');
    expect(meta.sendTemplateMessage).toHaveBeenCalledWith(expect.objectContaining({
      to: '919876543210',
      templateName: WELCOME_TEMPLATE_NAME,
      components: [{ type: 'body', parameters: [{ type: 'text', text: 'Asha' }, { type: 'text', text: 'Sunrise Clinic' }] }],
    }));
    expect(welcomeState().awaitingApproval).toBe(false);
  });
});

describe('template library', () => {
  it('refuses a name that already exists in that language', async () => {
    meta.listMessageTemplates.mockResolvedValue({ templates: [{ id: 't', name: 'promo_one', language: 'en', status: 'APPROVED', category: 'MARKETING' }], nextCursor: null });
    await expect(createPlatformTemplate({ name: 'promo_one', language: 'en', category: 'MARKETING', body: 'Hello there' }, 'a')).rejects.toThrow(/already exists/);
  });

  it('will not delete the template used for the welcome message', async () => {
    await createWelcomeTemplate('admin@example.com');
    await expect(deletePlatformTemplate(WELCOME_TEMPLATE_NAME, 'a')).rejects.toThrow(/welcome message/);
    expect(meta.deleteMessageTemplate).not.toHaveBeenCalled();
  });
});
