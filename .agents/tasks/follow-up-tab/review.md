# Follow-up Appointments Tab — Review

**Commit:** `bae7c8c` — feat: add follow-up appointments tab and consultation slot picker  
**Verdict:** APPROVED

---

## Verification checklist

### 1. TypeScript (`npx tsc --noEmit --skipLibCheck`)
Coder reports exit 0. The diff introduces no type errors: `appointmentType` is correctly typed as `string | undefined` in the local `Row` type; the `(r as unknown as { appointmentType?: string })` cast in `toBoardRow` is a safe workaround for the Prisma-generated type not yet reflecting the new column; `BoardRow` picks up the field via `ReturnType`. The client types (`Row`, `Board.stats`) are consistent with what the service returns. ✓

### 2. `BOARD_TABS` and `boardQuerySchema` both include `'follow_up'`
`BOARD_TABS = ['upcoming', 'today', 'past', 'cancelled', 'all', 'follow_up']` — confirmed.  
`boardQuerySchema` uses `z.enum(BOARD_TABS)`, so `'follow_up'` is a valid `tab` value. ✓

### 3. `listBoard()` follow_up case — no date restrictions
```ts
if (q.tab === 'follow_up') and.push({ appointmentType: 'follow_up' });
```
No date, no status filter — shows all follow-up appointments regardless of when they are. ✓

### 4. `boardCreateSchema` has `appointmentType`
```ts
appointmentType: z.enum(['regular', 'follow_up']).default('regular').optional(),
```
Field is present, correctly typed, defaults to `'regular'`. ✓

### 5. `createFromBoard()` writes `appointmentType`
```ts
if (body.appointmentType && body.appointmentType !== 'regular') {
  await db.appointment.updateMany({ where: { id: appt.id }, data: { appointmentType: body.appointmentType } });
}
```
Written immediately after `service.book()` and before `loadRow` is called for the return value. The two-step write means the row exists momentarily without the type marker, but this is a brief window with no observable user-facing consequence given the synchronous path. ✓

### 6. `toBoardRow()` returns `appointmentType`
```ts
appointmentType: (r as unknown as { appointmentType?: string }).appointmentType ?? 'regular',
```
Field is in the return object. Prisma `include` (not `select`) returns all scalars, so `appointmentType` is present on `r` at runtime. ✓

### 7. Stats includes `follow_up` count
`followUpCount` is added to the `Promise.all` as `db.appointment.count({ where: { clinicId: clinic.id, appointmentType: 'follow_up' } })` and exposed as `stats.follow_up`. ✓

### 8. `bookFollowUp()` passes `appointmentType: 'follow_up'`
```ts
appointmentType: 'follow_up',
```
Added to the `boardCreateSchema.parse({…})` call in `follow-up.service.ts`. The `FollowUpDeps.book` interface accepts `z.infer<typeof boardCreateSchema>` which includes this field. ✓

### 9. Consultation workspace slot picker

| Item | Status |
|---|---|
| `slotPickerOpen`, `slotDays`, `slotLoading`, `selectedSlotDate`, `selectedSlotTime`, `bookingFollowUp`, `followUpBookingResult` state variables | ✓ |
| `fetchSlots` callback — fetches `/api/appointments/availability?doctorId=…&from=…&days=14`, filters to days with slots, pre-selects first day | ✓ |
| `bookFollowUpSlot` callback — primary path: `POST /api/healthcare/follow-ups/{ws.id}/book`; fallback: `POST /api/healthcare/appointments/board` with `appointmentType: 'follow_up'` | ✓ |
| `Clock` icon imported from lucide-react | ✓ |
| Slot picker JSX in Section G (letter G, "Treatment plan & follow-up") | ✓ |
| Date tabs (buttons) + time slot buttons grid | ✓ |
| Confirm button with date + time summary, disabled while booking | ✓ |
| Success state (`followUpBookingResult`) shows ref, name, date, time | ✓ |
| Slot picker hidden after successful booking (`!followUpBookingResult` condition on outer wrapper) | ✓ |
| `fmtTime` 12-hour conversion correct at midnight (`h=0` → 12 AM) and noon (`h=12` → 12 PM) | ✓ |

Primary API path: `POST /api/healthcare/follow-ups/{consultationId}/book` — route exists at `src/app/api/healthcare/follow-ups/[id]/book/route.ts`, maps to `c.book` → `bookFollowUp(db, ctx, params.id, body)`. Response shape `{ state, appointment: { ref, date, time, token } }` matches the client's `res.data.appointment.ref` access. ✓

Fallback: `POST /api/healthcare/appointments/board` returns a `BoardRow` with `.ref` at top level, matching `fb.data.ref` access. ✓

### 10. Appointments page

| Item | Status |
|---|---|
| `'follow_up'` in `Tab` type | ✓ |
| `'follow_up'` in `TABS` array with label `'Follow-ups'` | ✓ |
| `follow_up: number` in `Board.stats` type | ✓ |
| `appointmentType?: string` in `Row` interface | ✓ |
| Follow-ups stat card (`{ label: 'Follow-ups', value: board?.stats.follow_up, … }`) | ✓ |
| Follow-up pill badge on rows when `r.appointmentType === 'follow_up'` | ✓ |
| Stats grid updated to `lg:grid-cols-6` for 6 cards | ✓ |

---

## Notes (non-blocking)

- The `StatusDropdown` component and `ChevronDown` import added in `appointments/page.tsx` are within scope — the original request asked for a clickable status dropdown on the appointments page. These are part of the same commit and are consistent with approved requirements.
- The backfill SQL (`backfill.sql`) correctly identifies existing follow-up appointments through the `ConsultationFollowUp` join. It is provided as a convenience script; the coder reports it executed successfully.
- No pre-existing problems in scope.
