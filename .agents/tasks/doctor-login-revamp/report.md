# Doctor Login Revamp — Implementation Report

## TypeScript result

`npx tsc --noEmit --skipLibCheck` — **0 errors**.

---

## Files changed

### Change 1 — Replace `DoctorLoginAccess` with email+password flow

**`src/components/healthcare/doctor-login-access.tsx`** — Full rewrite.

- Kept the same export name `DoctorLoginAccess` and props interface.
- **Guard (doctorId null):** `Notice` with `KeyRound` icon and updated text.
- **Load error:** Existing retry notice preserved.
- **Loading skeleton:** `animate-pulse` skeleton preserved.
- **Feature unavailable:** Existing `Notice` preserved.
- **No login — create form:**
  - Heading "Create login credentials" with sub-text.
  - Email row: read-only styled `div` showing `defaultEmail` by default. Checkbox "Use a different email for login" toggles an editable `<Input>` for a custom email.
  - Password and confirm password fields (`type="password"`, min 8 chars).
  - Client-side validation: valid email, min 8-char password, passwords match.
  - `POST /api/healthcare/doctors/${doctorId}/login/direct` via existing `api` helper.
  - On success: `toast.success` and `load()` to refresh.
  - Inline error paragraph with `role="alert"`.
  - `busy` state shows `Loader2` spinner on the submit button.
- **Login exists — active panel:**
  - Kept `CreatedPanel`, green "Login active" panel, `ConfirmationDialog` / "Remove login" button, and bullet-list notices exactly as before.
  - Added "Reset password" `variant="outline"` `size="sm"` button with `KeyRound` icon.
  - **Reset form step A:** Masked email (`s***@g***.com`), "Send OTP to email" button → `POST /api/healthcare/doctors/${doctorId}/login/reset`.
  - **Reset form step B:** `OtpInput`, new password + confirm, "Reset password" button → `PATCH /api/healthcare/doctors/${doctorId}/login/reset`. On success: `toast.success` and exit reset form.
  - "Cancel" button returns to normal active-panel state.
- **Removed:** All WhatsApp OTP code (`sendOtp`, `verifyOtp`, resend countdown, phone field, `sent` state, `MessageCircle` icon, channel notices).
- `OtpInput` import retained for the reset flow.

---

### Change 2a — Password reset service functions

**`src/server/services/doctor-login.service.ts`**

- Updated `node:crypto` import to include `createHash`, `randomBytes`, and `timingSafeEqual` (was only `randomInt`).
- Added process-wide `passwordResetOtpStore` (a `Map<string, ResetEntry>` on `globalThis`, same pattern as `doctorOtpStore`).
- Added `hashResetCode` helper (SHA-256 with salt).
- Added `passwordResetSchema` (6-digit code + newPassword min 8 / max 128).
- Added `sendPasswordResetOtp`: asserts admin, loads doctor, generates 6-digit code, hashes + stores it (10-min TTL, 5-attempt limit), sends via `sendSystemEmail`, returns masked email and `expiresAt`.
- Added `resetPasswordWithOtp`: asserts admin, looks up stored entry, timing-safe compares hashed code, increments attempts / burns on 5 failures, hashes new password, updates `systemDb.user`, revokes sessions via `deps.endSessions`, notifies admins, returns `{ reset: true }`.

### Change 2b — Controller handlers

**`src/server/controllers/doctor-login.controller.ts`**

- Added imports: `sendPasswordResetOtp`, `resetPasswordWithOtp`, `passwordResetSchema`.
- Added `sendResetOtp` handler: `POST`, rate-limit 5/10 min.
- Added `resetPassword` handler: `PATCH`, rate-limit 10/10 min.

### Change 2c — New API route

**`src/app/api/healthcare/doctors/[id]/login/reset/route.ts`** — New file.

```ts
export const POST = c.sendResetOtp;
export const PATCH = c.resetPassword;
```

---

### Change 3a — Super-admin doctors API

**`src/app/api/super-admin/doctors/route.ts`** — New file.

- Same `isAuthed()` pattern as `users/route.ts`.
- **GET:** `prisma.user.findMany({ where: { role: 'doctor' }, include: { profile, doctorProfile: { include: { clinic } } } })` — returns `{ id, email, fullName, clinicName, tenantId, createdAt }[]`.
- **PATCH:** Accepts `{ id, email?, fullName?, password? }`. Updates user/profile for email/fullName, hashes password and revokes sessions if `password` supplied.

### Change 3b — Super-admin doctors page

**`src/app/super-admin/doctors/page.tsx`** — New file.

- Styled to match `users/page.tsx` exactly (same design system: `border-slate-200`, `text-xs`, violet accents, `motion`/`AnimatePresence` from `framer-motion`).
- Table columns: Doctor name, Login email, Clinic, Tenant ID, Created.
- Per row: "Reset password" button opens `ResetPasswordModal`; "Edit details" button opens `EditDoctorModal`.
- Both modals match the `UserModal` style.
- Header: "Doctor Accounts" with `Stethoscope` icon. Summary line showing count.
- Search input filters by name or email.

### Change 3c — Super-admin nav link

**`src/app/super-admin/super-admin-shell.tsx`**

- Added `Stethoscope` to the `lucide-react` import.
- Added `{ href: '/super-admin/doctors', label: 'Doctors', icon: Stethoscope, title: 'Doctors' }` to the `NAV` array after the `/super-admin/users` entry.
