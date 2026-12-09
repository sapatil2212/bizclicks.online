# Doctor Photo → Navbar Sync — Implementation Report

## Commit
`03527e0` — `feat: sync doctor profile photo to navbar after edit-modal save`

## What changed

### `src/server/controllers/clinic-directory.controller.ts`
`toDoctor()` now includes `userId: d.userId ?? null` in its return value.
This exposes the auth-user link on every doctor response without changing
any other behaviour.

### `src/components/healthcare/api.ts`
`DirectoryDoctor` gains `userId: string | null`.

### `src/components/healthcare/doctor-form-modal.tsx`
- Imports `useAuth` from `@/hooks/use-auth`.
- Destructures `{ user, refreshProfile }` at the top of the component.
- After a successful `save()`, two conditions are checked:
  1. `form.photoUrl` differs from `doctor.photoUrl` (photo actually changed).
  2. `doctor.userId === user.id` (the doctor being edited is the logged-in user's own record).
- When both conditions hold, the code PATCHes `/api/auth/account` with
  `{ avatarUrl: form.photoUrl || null }` then calls `refreshProfile()`.
  The navbar re-renders with the new photo immediately.
- When either condition is false (admin editing someone else's doctor, or
  photo unchanged) the PATCH is skipped entirely.
- The error from the PATCH is caught silently; the doctor record was already
  saved and the user gets the main success toast. The navbar syncs on next
  login in the worst case.

## Files NOT modified
- `src/components/healthcare/doctor-add-form.tsx` — no changes by this step.
- `src/components/doctor/doctor-account-settings.tsx` — no photo upload; no change needed.

## Verification
- `npx tsc --noEmit` — **0 errors**.
- Logic trace:
  - `doctor.userId === user.id` && `form.photoUrl !== doctor.photoUrl` → PATCH + `refreshProfile()` executes.
  - `doctor.userId !== user.id` → PATCH skipped.
  - `doctor` is `null` (new doctor creation) → `isOwnProfile` is `false`; block skipped.
