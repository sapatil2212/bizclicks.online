# Doctor Edit Fixes — Implementation Report

## Files Changed

### 1. `src/components/healthcare/doctor-form-modal.tsx`
- **FormState**: replaced `departmentIds: string[]` with `departmentId: string`
- **`initial()` function**: replaced `departmentIds: d?.departments.map((x) => x.id) ?? []` with `departmentId: d?.departments?.[0]?.id ?? ''`
- **`save()` payload**: replaced `departmentIds: form.departmentIds` with `departmentIds: form.departmentId ? [form.departmentId] : []`
- **Removed** `toggleDept` function
- **`activeDepts`**: changed to `departments.filter((d) => d.isActive || d.id === form.departmentId)` (single-id check)
- **`'practice'` step JSX**: replaced pill-toggle UI with a plain `<select>` element (value bound to `form.departmentId`)
- **Review panel (`'leaves'` step aside)**: changed `Departments` row to `Department` using `departments.find((d) => d.id === form.departmentId)?.name`

### 2. `src/components/healthcare/doctor-login-access.tsx`
- Added six new state variables: `showEditCreds`, `editEmail`, `editPassword`, `editConfirmPassword`, `editError`, `editBusy`
- Added `cancelEditCreds` helper that resets all edit state
- Added `handleEditCreds` async submit handler with full validation (empty-fields check, email format, password length, password match) and `PATCH /api/healthcare/doctors/${doctorId}/login/direct` call
- Added **Edit credentials** button in the active panel button row (between Reset password and Remove login)
- Added the edit panel JSX (shown when `showEditCreds` is true), containing current email read-only display, new email field, new password field, confirm password field, error display, and Save/Cancel controls

### 3. `src/server/services/doctor-login.service.ts`
- Added `directUpdateSchema` (after `directCreateSchema`): zod object with optional `email` and `password`, refined to require at least one
- Added `updateUser` method signature to `DoctorLoginDeps.users` interface
- Added `updateUser` implementation to `defaultDeps.users`: updates `user.email`/`passwordHash` via `systemDb.user.update`, updates profile email via `systemDb.profile.updateMany`
- Added `updateDoctorLoginDirect` function: permission check, load doctor, verify login exists, normalize and validate email (check uniqueness against other users), hash password if provided, revoke sessions on password change, call `deps.users.updateUser`, upsert `doctorDetail.email`, send admin notification

### 4. `src/server/controllers/doctor-login.controller.ts`
- Added `directUpdateSchema` and `updateDoctorLoginDirect` to the import from `doctor-login.service`
- Added `directUpdate` handler inside `doctorLoginController` (operation `doctors.login.direct_update`, `PATCH` semantics, rate-limited to 20/10 min)

### 5. `src/app/api/healthcare/doctors/[id]/login/direct/route.ts`
- Added `export const PATCH = c.directUpdate;`

### 6. `src/server/services/tenant-notifications.ts`
- Added `'doctor_login_updated'` to `TENANT_NOTIFICATION_TYPES` array (required for the new service function's `notifyAdmins` call)

### 7. `src/server/services/doctor-login.service.test.ts`
- Added `updateUser: vi.fn(async () => undefined)` to the `users` mock object in `makeDeps()` to satisfy the updated `DoctorLoginDeps` interface

## TypeScript Check Result

```
npx tsc --noEmit --skipLibCheck
```

**No errors** (exit code 0).
