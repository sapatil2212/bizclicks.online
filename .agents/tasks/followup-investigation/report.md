# Follow-Up Appointment Feature — Investigation Report

**Workspace:** `E:\Full Stack Projects\WhatsApp-CRM-3`  
**Date:** 2026-12-08  
**Goal:** Complete implementation map for the follow-up appointments tab on `/healthcare/appointments`

---

## Executive Summary

The core follow-up infrastructure **already exists** but is **not surfaced on the Appointments page**. The system has:

1. `Consultation.followUpDate` (a `DateTime @db.Date` field on the `Consultation` model) — the date the doctor sets during a consultation.
2. `ConsultationFollowUp` model — tracks the state of each follow-up (`due` → `invited` → `booked` → `closed`).
3. `follow-up.service.ts` — full booking, inviting, closing, and WhatsApp-invite logic.
4. A `followup_invite` WhatsApp template event for the "Follow-up visit due" notification.

What is **missing**:
- A **"Follow-up" tab** on the Appointments board page that shows booked follow-up appointments separately from regular ones.
- A way to **identify booked follow-up appointments** on the board (the `Appointment` model has no `type` field or `parentConsultationId` field — the only link is `ConsultationFollowUp.appointmentId`).
- A **staff-facing flow** in the consultation workspace to book a slot immediately after the doctor sets a follow-up date, without going to the separate Consultations → Follow-ups tab.

No new schema migration is required for the WhatsApp notification flow or the follow-up booking logic itself. One optional schema change (`appointmentType` or `sourceConsultationId` on `Appointment`) would make the follow-up tab query simple and clean, but can be avoided by joining through `ConsultationFollowUp`.

---

## 1. Schema — Appointment Model

**File:** `prisma/schema.prisma` (lines ~1055–1085)

```prisma
model Appointment {
  id              String   @id @default(uuid())
  clinicId        String
  clinic          Clinic   @relation(...)
  contactId       String
  contact         Contact  @relation(...)
  doctorId        String?
  doctor          Doctor?  @relation(...)
  appointmentDate DateTime @db.Date
  appointmentTime String
  status          String   @default("scheduled")  // scheduled, completed, cancelled
  remindersSent   Json?    // {token, source, confirmation, r_1d, r_2h, r_1h, ...}
  feedbackSent    Boolean  @default(false)
  followupSent    Boolean  @default(false)
  patientName     String?
  patientAge      String?
  reasonForVisit  String?
  sheetsSynced    Boolean  @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  intakes          PatientIntake[]
  detail           AppointmentDetail?
  feedback         PatientFeedback[]
  notificationLogs AppointmentNotificationLog[]
  consultation     Consultation?

  @@index([clinicId])
  @@index([contactId])
  @@index([doctorId])
  @@index([status, feedbackSent])
  @@index([status, followupSent])
}
```

**Key findings:**
- **No `followUpOf` / `parentId` / `appointmentType` field exists.** The model is a flat list of appointments with no structural link back to the consultation that generated a follow-up booking.
- `remindersSent` is a JSON blob that tracks which lifecycle messages were sent (tokens, source, r_1d, r_2h, etc.) but nothing about whether this is a follow-up booking.
- The `AppointmentDetail` side-table (1:1) stores `source` (`dashboard | booking_link | whatsapp_ai | whatsapp`) but no follow-up flag.
- The only way to know an appointment is a follow-up is `ConsultationFollowUp.appointmentId` pointing at that appointment.

---

## 2. ConsultationFollowUp Model

**File:** `prisma/schema.prisma`

```prisma
model ConsultationFollowUp {
  id              String       @id @default(uuid())
  tenantId        String
  clinicId        String
  consultationId  String       @unique
  consultation    Consultation @relation(...)
  contactId       String
  doctorId        String?
  dueDate         DateTime     @db.Date
  status          String       @default("due")  // due | invited | booked | closed
  invitedAt       DateTime?
  invitedBy       String?
  inviteChannel   String?
  inviteDate      DateTime?    @db.Date
  inviteExpiresAt DateTime?
  reminderSentAt  DateTime?
  appointmentId   String?      // ← links to the booked follow-up Appointment
  bookedAt        DateTime?
  bookedVia       String?      // staff | whatsapp
  bookedBy        String?
  closedReason    String?
  closedNote      String?
  closedBy        String?
  closedVia       String?
  closedAt        DateTime?
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt
}
```

`ConsultationFollowUp.appointmentId` is the bridge: when a follow-up is booked, this is set to the resulting appointment's id.

---

## 3. Consultation Model

**File:** `prisma/schema.prisma`

```prisma
model Consultation {
  id             String   @id @default(uuid())
  appointmentId  String   @unique
  contactId      String
  doctorId       String?
  status         String   @default("in_progress")  // in_progress | completed | cancelled
  chiefComplaint Json?
  vitals         Json?
  history        Json?
  examination    String?
  diagnoses      Json?
  investigations Json?
  treatmentPlan  String?
  followUpDate   DateTime? @db.Date   // ← THE FOLLOW-UP DATE
  revision       Int       @default(0)
  ...
  prescription   Prescription?
  followUp       ConsultationFollowUp?
}
```

**`followUpDate`** exists on `Consultation`, not on `Prescription`. It is set via the consultation workspace `PATCH /api/healthcare/consultations/:id` body field `followUpDate`.

---

## 4. Prescription Model

**File:** `prisma/schema.prisma`

```prisma
model Prescription {
  id                String   @id @default(uuid())
  consultationId    String   @unique
  contactId         String
  doctorId          String?
  prescriptionNo    String   @db.VarChar(32)
  status            String   @default("draft")  // draft | finalized
  medicines         Json?
  advice            Json?    // includes { followUp?: string } as a text field
  snapshot          Json?    // frozen copy at finalization
  pdf               Bytes?
  ...
  deliveryStatus    String   @default("not_sent")
}
```

**Key finding:** `Prescription` has **no `followUpDate` field**. The follow-up date lives on `Consultation.followUpDate`. The `Prescription.advice` JSON has a `followUp?: string` field (free-text advice text, not a date). This is by design — the consultation owns the clinical follow-up date, not the prescription.

---

## 5. Appointments Board API

**Files:**
- `src/app/api/healthcare/appointments/board/route.ts` → delegates to `appointment-board.controller.ts`
- `src/server/controllers/appointment-board.controller.ts`
- `src/server/services/appointment-board.service.ts`

### GET Board Query Parameters (`boardQuerySchema`)

```ts
z.object({
  tab:      z.enum(['upcoming', 'today', 'past', 'cancelled', 'all']).default('upcoming'),
  status:   z.enum(['scheduled', 'completed', 'cancelled', 'no_show']).optional(),
  doctorId: z.string().uuid().optional(),
  from:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to:       z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  search:   z.string().trim().max(100).optional(),
  page:     z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
})
```

**Tab filter logic:**
| Tab | Where clause |
|---|---|
| `upcoming` | `status=scheduled AND appointmentDate >= today` |
| `today` | `appointmentDate = today` |
| `past` | `(appointmentDate < today OR status IN [completed, no_show]) AND status != cancelled` |
| `cancelled` | `status = cancelled` |
| `all` | no extra filter |

**No `followUp` tab exists.** There is no `appointmentType` or `isFollowUp` filter anywhere in the board query schema.

### POST (Create) Board Payload (`boardCreateSchema`)

```ts
{
  name:            string,
  phone:           string (optional),
  email:           string (optional),
  age:             string (optional, digits only),
  gender:          enum optional,
  doctorId:        uuid,
  departmentId:    uuid optional,
  date:            YYYY-MM-DD,
  time:            HH:mm,
  complaint:       string optional,
  whatsappConsent: boolean,
}
```

No `appointmentType` or `sourceConsultationId` field exists in the create payload.

### PATCH Actions (`boardActionSchema` — discriminated union)

| `action` | Additional fields | What happens |
|---|---|---|
| `status` | `status: scheduled\|completed\|cancelled\|no_show`, `notify: boolean` | Sets appointment status; sends WhatsApp for cancellation only |
| `reschedule` | `date`, `time`, `doctorId?`, `notify` | Reschedules; resets reminder log; sends rescheduled WhatsApp |
| `remind` | — | Fires a manual WhatsApp reminder |
| `edit` | `name`, `age`, `gender?`, `email?`, `complaint?`, `departmentId?` | Updates patient info only |

**No follow-up action exists on the board PATCH.**

---

## 6. Existing Tab IDs and Front-End Page

**File:** `src/app/(dashboard)/healthcare/appointments/page.tsx`

```ts
type Tab = 'upcoming' | 'today' | 'past' | 'cancelled' | 'all';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'today', label: 'Today' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All' },
];
```

The page fetches: `GET /api/healthcare/appointments/board?tab=...&page=...&pageSize=...&search=...&doctorId=...&from=...&to=...`

The `MESSAGE_LABEL` map already includes:
```ts
{ followup_3d: '3-day follow-up' }
```
But this is for the lifecycle message label (shown in the appointment's notification history), not a tab type.

---

## 7. Availability API

**File:** `src/app/api/appointments/availability/route.ts` → `appointment.controller.ts` → `AppointmentService.availability()`

**Query params (`availabilityQuerySchema`):**
```ts
{
  doctorId: uuid (required),
  from:     YYYY-MM-DD (optional, defaults to today),
  days:     1–31 integer (default 7),
}
```

**Response shape (from `doctorAvailabilityDtoSchema`):**
```ts
{
  days: Array<{
    date:         string,  // YYYY-MM-DD
    slots:        string[], // HH:mm strings, free only
    closedReason: string | null,
  }>
}
```

The follow-up service already uses this: `deps.availability(db, doctorId, from, OFFER_LOOKAHEAD_DAYS)` where `OFFER_LOOKAHEAD_DAYS = 14`.

---

## 8. WhatsApp Notification Keys and Sending

**File:** `src/server/services/appointment-notify.ts`, `src/lib/whatsapp/appointment-template-library.ts`

### NotifyEvent type
```ts
type NotifyEvent = 
  | 'confirmation' | 'token_confirmation'
  | 'reminder' | 'doctor_ready' | 'reinstated'
  | 'cancelled' | 'rescheduled' | 'no_show' | 'completed'
  | 'prescription' | 'member_welcome' | 'queue_status'
  | 'followup_invite'   // ← THE FOLLOW-UP INVITE TEMPLATE
  | 'followup'          // ← text-only, no template (inside 24h window)
```

### Template event → library key mapping
| Event | Library key |
|---|---|
| `confirmation` | `appointment_confirmation` |
| `token_confirmation` | `appointment_token_confirmation` |
| `reminder` | `appointment_reminder` |
| `cancelled` | `appointment_cancelled` |
| `rescheduled` | `appointment_rescheduled` |
| `completed` | `appointment_completed` |
| `no_show` | `appointment_no_show` |
| `followup_invite` | `appointment_follow_up_due` |
| `queue_status` | `appointment_live_queue_status` |

### How sending works
`deliverAppointmentMessage(input: DeliverInput)`:
1. Checks the 24h WhatsApp messaging window for the contact.
2. Inside window → sends plain text via `sendText()`.
3. Outside window → finds the tenant's approved + enabled template for the event type, fills variables, calls `sendTemplate()`.
4. Records the attempt in `AppointmentNotificationLog` (idempotent via `eventKey`).

For a follow-up confirmation, `event: 'confirmation'` with `eventKey: "confirmation@{date} {time}"` is used (same as a regular booking confirmation — it goes through the same path in `createFromBoard`).

---

## 9. Lifecycle Reminder Logic

**File:** `src/server/services/appointment-lifecycle.ts`

**Steps and when they fire (all recorded in `Appointment.remindersSent`):**

| Step | Trigger |
|---|---|
| `confirmation` | Within 6h of booking, if not yet sent |
| `queue_link` | After confirmation, within 48h, if public site |
| `r_1d` | 3h–25h before appointment |
| `r_2h` | 1.25h–2.25h before |
| `r_1h` | ≤1.25h before |
| `r_30m` | ≤36min before (off by default) |
| `completed` | After status = completed, within 48h |
| `health_2d` | 48–72h after appointment |
| `followup_3d` | 72–120h after appointment (the generic "it's time to book your follow-up" nudge) |
| `no_show` | After status = no_show, within 72h |

The `followup_3d` step fires for **all** completed appointments and sends `"📋 Hello {name}, it's time to check in after your visit ... If the doctor advised a follow-up, you can book it here: {booking_link}."` This is a generic nudge, not a targeted invitation.

The **targeted follow-up invitation** (`followup_invite` template) is sent by `follow-up.service.ts` when staff click "Invite on WhatsApp" from the Follow-ups tab on the Consultations page.

Booked follow-up appointments get **the same lifecycle reminders** as regular appointments (confirmation, r_1d, r_2h, r_1h, completed, etc.) because they are plain `Appointment` rows with no type distinction.

---

## 10. Follow-Up Service and Flow

**Files:**
- `src/server/services/follow-up.service.ts`
- `src/lib/healthcare/follow-up.ts` (pure state machine)
- `src/app/api/healthcare/follow-ups/[id]/route.ts` → `GET` detail
- `src/app/api/healthcare/follow-ups/[id]/close/route.ts` → `POST` close
- `src/app/api/healthcare/follow-ups/[id]/book/route.ts` → `POST` book
- `src/app/api/healthcare/follow-ups/[id]/invite/route.ts` → `POST` invite on WhatsApp
- `src/app/api/healthcare/follow-ups/[id]/reopen/route.ts` → `POST` reopen

**Current booking flow (staff-initiated):**
1. Doctor sets `Consultation.followUpDate` in the consultation workspace.
2. Staff sees it in the **Consultations page → Follow-ups due** tab.
3. Staff clicks **"Book"** → opens a slot picker → `POST /api/healthcare/follow-ups/:id/book` with `{ date, time, notify }`.
4. `bookFollowUp()` calls `createFromBoard()` with `complaint: 'Follow-up visit'`.
5. `ConsultationFollowUp.appointmentId` = new appointment id; `status` = `'booked'`.
6. The new appointment gets a WhatsApp confirmation (if consent).

**WhatsApp-initiated flow:**
1. Staff clicks **"Invite on WhatsApp"** → sends `followup_invite` template / slot list.
2. Patient picks a slot from WhatsApp → `ai-healthcare.service.ts` books it and calls `markFollowUpBooked()`.

**What is missing for the user request:** A "Follow-up" tab on the Appointments page (at `/healthcare/appointments`) that shows all appointments that were booked as follow-ups. The tab needs to identify these appointments.

---

## 11. How to Identify Follow-Up Appointments

Currently, follow-up booked appointments set `reasonForVisit = 'Follow-up visit'` (hardcoded in `follow-up.service.ts`, line ~478). This is brittle (staff can type the same phrase for a regular booking).

The clean solution is to join through `ConsultationFollowUp`:
```sql
SELECT a.* FROM Appointment a
INNER JOIN ConsultationFollowUp cf ON cf.appointmentId = a.id
WHERE a.clinicId = :clinicId
```

An alternative is adding a new field `appointmentType String? @default("regular")` on `Appointment` with possible values `regular | follow_up`. This requires a migration but makes filtering trivially fast with an index.

---

## 12. Required Migration

### Option A — No migration (JOIN approach)
Identify follow-up appointments at query time by joining `ConsultationFollowUp ON appointmentId = Appointment.id`. No schema changes needed. Slightly heavier query.

### Option B — Recommended: add `appointmentType` field (one migration)

```prisma
model Appointment {
  ...
  // "regular" | "follow_up"
  appointmentType String @default("regular") @db.VarChar(20)
  ...
  @@index([clinicId, appointmentType])
}
```

Migration SQL:
```sql
ALTER TABLE `Appointment`
  ADD COLUMN `appointmentType` VARCHAR(20) NOT NULL DEFAULT 'regular';

-- Back-fill from ConsultationFollowUp
UPDATE `Appointment` a
INNER JOIN `ConsultationFollowUp` cf ON cf.appointmentId = a.id
SET a.appointmentType = 'follow_up';

CREATE INDEX `Appointment_clinicId_appointmentType_idx`
  ON `Appointment`(`clinicId`, `appointmentType`);
```

The `boardCreateSchema` gains an optional `appointmentType` field; `createFromBoard` and the follow-up service's `book()` path set it to `'follow_up'` when appropriate.

---

## 13. Slot Picker Component

The existing slot picker is used in the Follow-ups panel on the Consultations page. The same `AppointmentService.availability()` endpoint is used. The board already supports full create with doctor + date + time — the UI for the follow-up booking dialog can reuse the existing slot-picker pattern that the follow-up service already uses.

Looking at `src/app/(dashboard)/healthcare/appointments/page.tsx`, the reschedule flow pops a date + time picker that calls the availability API; the same component can be repurposed for the follow-up slot picker.

---

## 14. Complete List of Files to Create or Modify

### Schema / Migration
| File | Change |
|---|---|
| `prisma/schema.prisma` | Add `appointmentType String @default("regular") @db.VarChar(20)` to `Appointment`; add index `@@index([clinicId, appointmentType])` |
| `prisma/migrations/[timestamp]_appointment_type/migration.sql` | CREATE new column, back-fill from `ConsultationFollowUp`, CREATE INDEX |

### Board Service
| File | Change |
|---|---|
| `src/server/services/appointment-board.service.ts` | 1. Add `'follow_up'` to `BOARD_TABS` and `boardQuerySchema`. 2. In `listBoard()`, add `if (q.tab === 'follow_up') and.push({ appointmentType: 'follow_up' })`. 3. Update `boardCreateSchema` to accept optional `appointmentType`. 4. In `createFromBoard()`, write `appointmentType` when provided. 5. Add `appointmentType` to `toBoardRow()` output. |

### Follow-Up Service
| File | Change |
|---|---|
| `src/server/services/follow-up.service.ts` | In `bookFollowUp()`, pass `appointmentType: 'follow_up'` to `boardCreateSchema.parse()`. |

### AI Healthcare Service
| File | Change |
|---|---|
| `src/services/ai-healthcare.service.ts` | In the WhatsApp booking path where `st.followUp` is set, include `appointmentType: 'follow_up'` when creating the appointment via the booking service. |

### Consultation Workspace Page
| File | Change |
|---|---|
| `src/app/(dashboard)/healthcare/consultations/[id]/page.tsx` | After saving `followUpDate`, show a **"Book follow-up slot now"** button. When clicked, it fetches slots from `/api/appointments/availability?doctorId=...&from=...&days=14` and opens the slot picker inline. On slot selection, calls `POST /api/healthcare/follow-ups/:consultationId/book` with `{ date, time, notify: true }`. |

### Appointments Page
| File | Change |
|---|---|
| `src/app/(dashboard)/healthcare/appointments/page.tsx` | 1. Add `'follow_up'` to `Tab` type. 2. Add `{ id: 'follow_up', label: 'Follow-ups' }` to `TABS` array. 3. The existing load function already passes `tab` as a query param — no extra wiring needed. 4. Optionally add a badge/pill on the follow-up tab label showing count of booked follow-ups. |

### Board API Route (no change needed)
The route file `src/app/api/healthcare/appointments/board/route.ts` just re-exports from the controller; no edit required there.

### WhatsApp Confirmation for Follow-Up Bookings
No separate template needed. The existing `confirmation` event / template is used. The message text already includes doctor name, date, time, token and ref. The only optional enhancement is adding "Follow-up visit" in the message; this can be done by detecting `appointmentType === 'follow_up'` in `notifyPatient()` text construction inside `createFromBoard()`.

---

## 15. Reminders for Follow-Up Bookings

No changes needed to the lifecycle engine. Follow-up appointments are plain `Appointment` rows; the lifecycle engine already sends them confirmation, r_1d, r_2h, r_1h, completed, etc. — same as regular appointments.

The existing `followup_3d` lifecycle step fires 3 days after any **completed** appointment and sends a generic re-booking nudge. For a booked follow-up appointment, once it is completed, this step will fire as usual. This is appropriate.

---

## 16. Conclusions and Recommendations

1. **No major infrastructure gaps.** The heavy lifting (follow-up state machine, WhatsApp invitation, slot availability, booking creation, notifications) is fully implemented.

2. **The only missing piece is display.** The `/healthcare/appointments` page needs a 6th "Follow-ups" tab. The board service needs to filter by `appointmentType = 'follow_up'`.

3. **Add `appointmentType` to `Appointment`** (Option B above). This is a small, safe additive migration. The alternative (JOIN on `ConsultationFollowUp`) works but adds a join to every board list query on this tab.

4. **Add an inline slot picker to the consultation workspace.** Right now, doctors set `followUpDate` but staff must navigate to a different page (Consultations → Follow-ups) to actually book the slot. Adding a "Book follow-up" action directly in the consultation workspace (after the follow-up date field) gives the doctor the ability to pick a slot and confirm it in one flow — matching the user's described workflow.

5. **WhatsApp flow for follow-up bookings is already complete.** `followup_invite` template sends slot options to the patient; `markFollowUpBooked()` closes the loop. The resulting appointment appears on the board; with the new tab it will appear under "Follow-ups".

6. **No prescription changes needed.** `followUpDate` lives on `Consultation`, not `Prescription`. The prescription `advice.followUp` is a text field (e.g. "Review in 2 weeks"), not a date — this is intentional and correct.

---

## Appendix: Quick Reference

### BOARD_TABS after change
```ts
export const BOARD_TABS = ['upcoming', 'today', 'past', 'cancelled', 'all', 'follow_up'] as const;
```

### boardQuerySchema `tab` after change
```ts
tab: z.enum(BOARD_TABS).default('upcoming')
```

### listBoard() follow_up case
```ts
if (q.tab === 'follow_up') and.push({ appointmentType: 'follow_up' });
```

### boardCreateSchema new field
```ts
appointmentType: z.enum(['regular', 'follow_up']).default('regular').optional()
```

### Availability API call (for slot picker in consultation workspace)
```
GET /api/appointments/availability?doctorId={id}&from={followUpDate}&days=14
```
Response: `{ days: [{ date, slots: string[], closedReason }] }`

### WhatsApp confirmation for follow-up booking
Sent automatically by `createFromBoard()` when `whatsappConsent: true`. Uses `event: 'confirmation'`, `eventKey: "confirmation@{date} {time}"`, same template as regular bookings.
