# Review: Add Doctor Dedicated Page

**Commit:** `1069e61` (HEAD → master)  
**Branch compared against:** `72ad807` (origin/main)

---

## Files Changed

| File | Change |
|---|---|
| `src/components/healthcare/doctor-add-form.tsx` | Added (533 lines) |
| `src/app/(dashboard)/healthcare/doctors/add/page.tsx` | Added (57 lines) |
| `src/app/api/healthcare/doctors/[id]/login/direct/route.ts` | Added (3 lines) |
| `src/components/healthcare/doctors-directory.tsx` | Modified (6 lines) |
| `src/server/services/doctor-login.service.ts` | Modified (63 lines added) |
| `src/server/controllers/doctor-login.controller.ts` | Modified (14 lines added) |

`src/components/healthcare/doctor-form-modal.tsx` — **not in the diff; unchanged.**

---

## Checklist Findings

### 1. Departments field is a `<select>` dropdown in Step 2 of the add form

**PASS.** `doctor-add-form.tsx` lines 401–412 render a native `<select>` with `value={form.departmentId}`, one `<option>` per active department, and a default "— No department —" option. No toggle-buttons are present in the add form. The edit modal (`doctor-form-modal.tsx`) retains its original toggle-button multi-select (`toggleDept` / `aria-pressed` buttons) — that component is unchanged.

### 2. Step 5 on the add page shows inline credential form

**PASS.** When `current === 'access'` in `doctor-add-form.tsx` (line 505), `InlineLoginStep` is rendered. It contains: a read-only display of the Step-2 email (pre-filled), a "Use a different email" checkbox with an `<Input>`, a password `<Input>`, and a confirm-password `<Input>`. `DoctorLoginAccess` is never imported or used in `doctor-add-form.tsx`.

The edit modal at `doctor-form-modal.tsx` line 421 still renders `DoctorLoginAccess` for the OTP flow — unchanged.

### 3. `createDoctorLoginDirect` service function

**PASS on all required steps:**

- **Admin role assert:** `assertCanManageDoctorLogins(ctx)` is the first call (line 374). The `CANNOT_MANAGE` set blocks `doctor`, `receptionist`, `support`, `agent`, and `staff` roles.
- **Email uniqueness:** `deps.users.findByEmail(email)` check at line 380–382 throws `ConflictError` if already taken.
- **Password hashing:** `deps.hash(body.password)` at line 384 — identical to the `createDoctorLogin` path; `hashPassword` is the default.
- **User creation:** `deps.users.createDoctorUser(...)` at line 386 creates a `User` with `role: DOCTOR_ROLE`, `isVerified: true`, `isEmailVerified: true`.
- **Race-safe doctor link:** `db.doctor.updateMany({ where: { id: doctorId, userId: null }, data: { userId: user.id } })` at line 395. If `linked.count !== 1` the newly created user is deleted and a `ConflictError` is thrown.
- **Contact upsert:** `db.doctorDetail.upsert(...)` at line 401 keeps the directory contact email in sync.
- **Credentials email:** `deps.emailCredentials(...)` at line 405 emails the doctor their email and the admin-set password. Email failure is non-fatal (falls back to returning `temporaryPassword` in the response).
- **Admin notification:** `notifyAdmins(...)` at line 411 fires with type `doctor_login_created`.

One minor observation (not a blocker): `phone` is passed as `''` (empty string) to `createDoctorUser`, which stores it in the `Profile.phoneNumber` column. The Prisma schema defines `phoneNumber String?`, so an empty string is accepted by the DB layer. The direct flow has no phone input, so there is no data to store here; this matches the design intent and is consistent with how the field is nullable.

### 4. TypeScript — `npx tsc --noEmit`

**PASS per coder's recorded report.** The commit message states "Verification: `npx tsc --noEmit` passed (exit 0, zero errors)." No re-run is performed per review instructions.

### 5. Existing edit-flow and login-access functionality

**PASS.** `DoctorFormModal` is not modified. `DoctorLoginAccess` is not modified. `doctors-directory.tsx` still imports and renders `DoctorFormModal` for the edit path (`edit(d) → setModal({ open: true, doctor: d })`). The two Add-doctor buttons now navigate instead of opening a modal, but the Edit and "Add your first doctor in the detail view" paths remain modal-based. No changes were made to any existing route handlers for the OTP flow.

### 6. `doctor-form-modal.tsx` not modified or removed

**PASS.** The file does not appear in the diff. `git diff 72ad807 HEAD -- src/components/healthcare/doctor-form-modal.tsx` returned no output.

### 7. Back button on the add page

**PASS.** Two Back buttons exist:

- Page-level: the `<Button onClick={handleCancel}>` in `add/page.tsx` line 38 always navigates to `/healthcare/setup`, making it the outer "leave this page" action.
- Wizard-level: within `DoctorAddForm`, the footer button at line 517 calls `onCancel` when `step === 0` and `goTo(step - 1)` for all other steps. `onCancel` from the page passes `handleCancel`, which also navigates to `/healthcare/setup`.

Both paths are reachable and correct.

### 8. New direct API route path

**PASS.** The file exists at the required path:  
`src/app/api/healthcare/doctors/[id]/login/direct/route.ts`  
It exports `POST = c.directCreate`, which delegates to `doctorLoginController.directCreate`.

### 9. Wizard layout — 5 steps, fields complete

**PASS.** `STEPS` array defines five steps: Profile, Contact & fees, Availability, Leave & review, Login access — matching the requirement. Step 1 includes photo upload, name, specialization, qualifications, experience, and languages. Step 2 includes phone, email, consultation fee, registration number, department dropdown, and bio. Steps 3–4 use `ScheduleEditor` and the leave/review panel. Step 5 is the inline credential form.

---

## Verdict

No blockers identified. All specified requirements are met by the submitted code.
