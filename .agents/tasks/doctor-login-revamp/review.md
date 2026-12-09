# Doctor Login Revamp — Review

## Evidence

**TypeScript build:** Coder's report (`report.md`) states `npx tsc --noEmit --skipLibCheck` exited 0. The `tsconfig.json` has `noUnusedParameters` unset (defaults false under `strict`), so unused destructured props do not cause errors.

---

## Change 1 — `doctor-login-access.tsx`

**Props interface.** `defaultPhone: string` is declared in the type annotation but not destructured. TypeScript does not error (no `noUnusedParameters` flag). The sole caller `doctor-form-modal.tsx:408` passes `defaultPhone={form.phone.trim()}`, satisfying the type. The prop is never used at runtime, which is intentional — the WhatsApp OTP flow was removed.

**Create flow.** Email defaults to `defaultEmail`; checkbox toggles a live `<Input>`. Validation checks EMAIL_RE, min-8 password, password match before POSTing to `/api/healthcare/doctors/${doctorId}/login/direct`. On success, `toast.success` fires and `load()` refreshes status. `doctorId === null` guard renders the "Save first" notice before any network call is possible. All pre-existing states (load error, loading skeleton, feature unavailable) are preserved.

**Active panel.** Green "Login active" row with email and created date is unchanged. "Remove login" button with `ConfirmationDialog` is unchanged. "Reset password" toggle button added.

**Reset flow.** Step A: masked email displayed, POST `/reset` → server emails OTP, response `{ sentTo, expiresAt }` consumed. Step B: `OtpInput` for 6-digit code, new password + confirm, PATCH `/reset`. Cancel at any step returns to the active panel and clears all reset state. `resetBusy` gates both buttons correctly. Submit disabled while `resetCode.length !== 6` on the verify step.

**WhatsApp OTP code.** Removed entirely from this component. The `sendOtp`/`verifyOtp` paths, resend countdown, phone field, and `MessageCircle` icon are all gone. The `OtpInput` import is retained for the reset flow — legitimate.

**Constraint: existing OTP routes unchanged.** `/api/healthcare/doctors/[id]/login/otp/route.ts` exports `POST = c.sendOtp` — confirmed unmodified. `/api/healthcare/doctors/[id]/login/route.ts` exports `GET/POST/DELETE` unchanged. The `sendLoginOtp` and `createDoctorLogin` service functions are unmodified.

---

## Change 2 — Password reset backend

**Service (`doctor-login.service.ts`).** `sendPasswordResetOtp`: asserts admin, loads doctor, verifies `userId` exists, generates a 6-digit code, salts and SHA-256 hashes it, stores entry in `globalThis.__pwdResetOtpStore` with 10-minute TTL and 5-attempt limit, sends via `sendSystemEmail`, returns masked email and ISO expiry. `resetPasswordWithOtp`: timing-safe comparison with `timingSafeEqual` on equal-length hex buffers, increments attempts on failure, burns the entry at 5 failures, hashes new password, calls `systemDb.user.update`, revokes sessions via `deps.endSessions`. Both functions call `assertCanManageDoctorLogins(ctx)`, so doctors and receptionists cannot reach them.

**OTP store.** Uses `globalThis` same as `doctorOtpStore`. Keyed by `doctorId` only (not `tenantId`) — a cross-tenant collision would require two doctors from different tenants to share the same UUID, which Prisma UUIDs prevent in practice. No issue.

**Controller (`doctor-login.controller.ts`).** `sendResetOtp` rate-limited to 5/10 min; `resetPassword` to 10/10 min. Both use `auth: 'tenant'`. Imports are correct.

**Route (`login/reset/route.ts`).** Three-line file: `POST = c.sendResetOtp`, `PATCH = c.resetPassword`. Correct HTTP semantics (POST to initiate, PATCH to apply).

---

## Change 3 — Super-admin doctor management

**API (`/api/super-admin/doctors/route.ts`).** `isAuthed()` mirrors the existing pattern in `users/route.ts`: reads `super_admin_session` or `admin_session` cookie and calls `verifySuperAdminToken`. GET fetches `role: 'doctor'` users with profile and clinic join. PATCH accepts `{ id, email?, fullName?, password? }`; validates `id` presence; updates `user.email` and `profile` when email provided; hashes password with `hashPassword` and calls `revokeAllSessionsForUser` when password provided. Both `hashPassword` and `revokeAllSessionsForUser` are confirmed exported from their respective modules.

**Email uniqueness in PATCH.** The handler does not validate email uniqueness before `prisma.user.update`. A duplicate email throws a Prisma unique constraint error caught by the try/catch and returned as a 500 with `{ error: msg }`. The super-admin page shows this as "Something went wrong" rather than a targeted message. This is a UX limitation, not a correctness or security failure — the unique constraint still holds and no data corruption occurs.

**Page (`/super-admin/doctors/page.tsx`).** Table renders `id, email, fullName, clinicName, tenantId, createdAt` from the GET response. `ResetPasswordModal` sends PATCH `{ id, password }`; `EditDoctorModal` sends PATCH `{ id, email?, fullName? }` only when values differ. Both modals handle loading and error states. Search filters client-side by name and email. No sensitive data (password hashes, session tokens) is returned from the GET endpoint. `AnimatePresence` from `framer-motion` wraps modals correctly.

**Shell (`super-admin-shell.tsx`).** `Stethoscope` added to the lucide import. NAV entry `{ href: '/super-admin/doctors', label: 'Doctors', icon: Stethoscope, title: 'Doctors' }` inserted after `/super-admin/users`. `isActive` matches with `pathname.startsWith(href)`, which correctly highlights the link on `/super-admin/doctors` and any sub-routes.

---

## Constraints check

| Constraint | Status |
|---|---|
| WhatsApp OTP service functions unchanged (`sendLoginOtp`, `createDoctorLogin`) | ✅ Confirmed — both functions present and unmodified in the service |
| `/login/otp` route unchanged | ✅ Confirmed — `POST = c.sendOtp` |
| `doctor-add-form.tsx` unchanged | ✅ Uses `login/direct` route already added in prior pass; not modified in this change |
| Existing "Login active" / "Remove login" behaviour unchanged | ✅ Confirmed |
| `tsc --noEmit --skipLibCheck` passes with zero errors | ✅ Per coder's recorded report |

---

## Verdict

No blockers found.
