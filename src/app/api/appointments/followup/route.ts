import { z } from 'zod';

import { createHandler } from '@/server/kernel';
import { runBookingFollowUps } from '@/server/services/booking-followup';
import { runFollowUpInviteReminders } from '@/server/services/follow-up.service';

/**
 * Cron (server ticker, every minute): remind patients who started booking an
 * appointment on WhatsApp but stopped replying (5 min, 5 h, 10 h), and send
 * the one reminder for consultation follow-up invitations left unanswered a day.
 */
export const POST = createHandler({
  operation: 'appointments.followup',
  auth: 'cron',
  response: z.object({ checked: z.number(), sent: z.number(), followUps: z.object({ checked: z.number(), sent: z.number() }) }),
  handle: async () => {
    const bookings = await runBookingFollowUps();
    // Isolated: a failure here must not hide the booking reminders' result.
    const followUps = await runFollowUpInviteReminders().catch(() => ({ checked: 0, sent: 0 }));
    return { ...bookings, followUps };
  },
});
export const GET = POST;
