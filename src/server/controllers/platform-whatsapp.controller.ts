/**
 * ChatNexGen's own WhatsApp number (super admin only).
 *
 *   GET/PUT/DELETE  /api/super-admin/integrations/whatsapp            status / connect / disconnect
 *   PUT             /api/super-admin/integrations/whatsapp/welcome    welcome message settings
 *   GET             /api/super-admin/integrations/whatsapp/templates  approved templates on the WABA
 *   POST            /api/super-admin/integrations/whatsapp/test       send the welcome template to a number
 *
 *   GET/POST/DELETE /api/super-admin/integrations/whatsapp/message-templates          every template (any status) / submit one to Meta / delete (?name=)
 *   POST            /api/super-admin/integrations/whatsapp/message-templates/welcome  create the ChatNexGen welcome template and use it
 */

import { z } from 'zod';

import { createHandler, requireSuperAdmin } from '../kernel';
import {
  connectionSaveSchema,
  createPlatformTemplate,
  createWelcomeTemplate,
  deletePlatformTemplate,
  listPlatformTemplates,
  listWelcomeTemplates,
  platformWhatsappStatus,
  removeConnection,
  saveConnection,
  saveWelcome,
  sendTestWelcome,
  templateCreateSchema,
  templateDeleteSchema,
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
  library: createHandler({ operation: 'admin.integrations.whatsapp.library', auth: 'superAdmin', response: loose, rateLimit: { limit: 30, windowMs: 60_000 }, handle: () => listPlatformTemplates() }),
  libraryCreate: createHandler({
    operation: 'admin.integrations.whatsapp.library.create',
    auth: 'superAdmin',
    body: templateCreateSchema,
    response: loose,
    status: 201,
    rateLimit: { limit: 10, windowMs: 60_000 },
    message: 'Template sent to Meta for approval.',
    async handle({ body }) {
      const admin = await requireSuperAdmin();
      return createPlatformTemplate(body, admin.email);
    },
  }),
  libraryDelete: createHandler({
    operation: 'admin.integrations.whatsapp.library.delete',
    auth: 'superAdmin',
    query: templateDeleteSchema,
    response: loose,
    rateLimit: { limit: 10, windowMs: 60_000 },
    message: 'Template deleted.',
    async handle({ query }) {
      const admin = await requireSuperAdmin();
      return deletePlatformTemplate(query.name, admin.email);
    },
  }),
  libraryWelcome: createHandler({
    operation: 'admin.integrations.whatsapp.library.welcome',
    auth: 'superAdmin',
    response: loose,
    rateLimit: { limit: 5, windowMs: 60_000 },
    async handle() {
      const admin = await requireSuperAdmin();
      return createWelcomeTemplate(admin.email);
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
