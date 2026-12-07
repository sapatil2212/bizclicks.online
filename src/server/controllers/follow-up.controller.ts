/**
 * Consultation follow-ups (Consultations page → "Follow-ups due").
 *
 *   GET  /api/healthcare/follow-ups/[id]          state, the day to offer, WhatsApp readiness
 *   POST /api/healthcare/follow-ups/[id]/close    close with a reason
 *   POST /api/healthcare/follow-ups/[id]/reopen   undo a close
 *   POST /api/healthcare/follow-ups/[id]/book     book a free slot now
 *   POST /api/healthcare/follow-ups/[id]/invite   ask the patient on WhatsApp to pick a slot
 *
 * `[id]` is the consultation id. A doctor's own login gets the doctor-scoped
 * client from createHandler, so only their own consultations are reachable.
 */

import { z } from 'zod';

import { createHandler, type AuthContext } from '../kernel';
import {
  bookFollowUp,
  bookFollowUpSchema,
  closeFollowUp,
  closeFollowUpSchema,
  followUpDetail,
  followUpParams,
  inviteFollowUp,
  inviteFollowUpSchema,
  reopenFollowUp,
} from '../services/follow-up.service';

const loose = z.any();

export const followUpController = {
  detail: createHandler({
    operation: 'followUps.detail',
    auth: 'tenant',
    params: followUpParams,
    response: loose,
    rateLimit: { limit: 120, windowMs: 60_000 },
    handle: ({ ctx, db, params }) => followUpDetail(db, ctx as AuthContext, params.id),
  }),
  close: createHandler({
    operation: 'followUps.close',
    auth: 'tenant',
    params: followUpParams,
    body: closeFollowUpSchema,
    response: loose,
    rateLimit: { limit: 60, windowMs: 60_000 },
    message: 'Follow-up closed.',
    handle: ({ ctx, db, params, body }) => closeFollowUp(db, ctx as AuthContext, params.id, body),
  }),
  reopen: createHandler({
    operation: 'followUps.reopen',
    auth: 'tenant',
    params: followUpParams,
    body: z.object({}).passthrough(),
    response: loose,
    rateLimit: { limit: 60, windowMs: 60_000 },
    handle: ({ ctx, db, params }) => reopenFollowUp(db, ctx as AuthContext, params.id),
  }),
  book: createHandler({
    operation: 'followUps.book',
    auth: 'tenant',
    params: followUpParams,
    body: bookFollowUpSchema,
    response: loose,
    rateLimit: { limit: 30, windowMs: 60_000 },
    handle: ({ ctx, db, params, body }) => bookFollowUp(db, ctx as AuthContext, params.id, body),
  }),
  invite: createHandler({
    operation: 'followUps.invite',
    auth: 'tenant',
    params: followUpParams,
    body: inviteFollowUpSchema,
    response: loose,
    rateLimit: { limit: 20, windowMs: 60_000 },
    handle: ({ ctx, db, params }) => inviteFollowUp(db, ctx as AuthContext, params.id),
  }),
};
