/**
 * ChatNexGen's own WhatsApp number (super admin only).
 *
 *   GET/PUT/DELETE  /api/super-admin/integrations/whatsapp            status / connect / disconnect
 *   PUT             /api/super-admin/integrations/whatsapp/welcome    welcome message settings
 *   GET             /api/super-admin/integrations/whatsapp/templates  approved templates on the WABA
 *   POST            /api/super-admin/integrations/whatsapp/test       send the welcome template to a number
 */

import { z } from 'zod';

import { createHandler, requireSuperAdmin } from '../kernel';
import {
  connectionSaveSchema,
  listWelcomeTemplates,
  platformWhatsappStatus,
  removeConnection,
  saveConnection,
  saveWelcome,
  sendTestWelcome,
  testSendSchema,
  welcomeSaveSchema,
} from '../services/platform-whatsapp.service';

const loose = z.any();

export const platformWhatsappController = {
  status: createHandler({ operation: 'admin.integrations.whatsapp.get', auth: 'superAdmin', response: loose, handle: () => platformWhatsappStatus() }),
  connect: createHandler({
    operation: 'admin.integrations.whatsapp.connect',
    auth: 'superAdmin',
    body: connectionSaveSchema,
    response: loose,
    rateLimit: { limit: 10, windowMs: 60_000 },
    message: 'WhatsApp number connected.',
    async handle({ body }) {
      const admin = await requireSuperAdmin();
      return saveConnection(body, admin.email);
    },
  }),
  disconnect: createHandler({
    operation: 'admin.integrations.whatsapp.disconnect',
    auth: 'superAdmin',
    response: loose,
    message: 'WhatsApp number disconnected.',
    async handle() {
      const admin = await requireSuperAdmin();
      return removeConnection(admin.email);
    },
  }),
  templates: createHandler({ operation: 'admin.integrations.whatsapp.templates', auth: 'superAdmin', response: loose, rateLimit: { limit: 30, windowMs: 60_000 }, handle: () => listWelcomeTemplates() }),
  welcome: createHandler({
    operation: 'admin.integrations.whatsapp.welcome',
    auth: 'superAdmin',
    body: welcomeSaveSchema,
    response: loose,
    message: 'Welcome message saved.',
    async handle({ body }) {
      const admin = await requireSuperAdmin();
      return saveWelcome(body, admin.email);
    },
  }),
  test: createHandler({
    operation: 'admin.integrations.whatsapp.test',
    auth: 'superAdmin',
    body: testSendSchema,
    response: loose,
    rateLimit: { limit: 10, windowMs: 60_000 },
    async handle({ body }) {
      const admin = await requireSuperAdmin();
      return sendTestWelcome(body, admin.email);
    },
  }),
};
