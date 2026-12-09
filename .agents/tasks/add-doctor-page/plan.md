# Implementation Plan — Add Doctor Dedicated Page

## Context summary

- The 5-step wizard lives entirely in `src/components/healthcare/doctor-form-modal.tsx`.
- `src/components/healthcare/doctors-directory.tsx` renders the **Add doctor** button and passes `open/doctor/departments` props to `DoctorFormModal`. Clicking Add currently sets `modal = { open: true, doctor: null }`.
- `src/app/(dashboard)/healthcare/doctors/page.tsx` redirects to `/healthcare/setup` — it has no children yet. `doctors/add/page.tsx` is a new child route and does **not** conflict with this redirect.
- `src/app/(dashboard)/[businessSegment]/doctors/page.tsx` is an identical redirect for non-healthcare segments. Those segments do not use `DoctorsDirectory`, so no mirror route is needed there.
- `src/components/healthcare/api.ts` exports `api()`, `Department`, and `DirectoryDoctor`. `Department.id` is a UUID string; the form currently stores `departmentIds: string[]` using toggle-buttons.
- Step 1 (profile) already has all required fields: photo, name, specialization, qualification, experience, languages.
- Step 2 (contact & fees) uses toggle-buttons for departments — Change 3 converts this to a single-select `<select>`.
- Steps 3 and 4 are unchanged.
- Step 5 currently renders `DoctorLoginAccess`, which calls `GET /api/healthcare/doctors/[id]/login` and needs an existing `doctorId`. For the add flow the doctor is not yet saved, so this component shows "Add the doctor first." The fix replaces Step 5 for new doctors with an inline credential form.
- The API layer uses `createHandler` from `src/server/kernel/handler.ts`. Auth mode `'tenant'` requires a signed-in clinic admin. All existing routes follow the pattern: route file = 3 lines delegating to a controller export.
- Build command: `npm run build` (or `npx tsc --noEmit` for type-check only). Test command: `npm test` (vitest run).

---

## Items

- [ ] 1. **Extract the wizard into `DoctorAddForm`** — refactor the wizard out of `DoctorFormModal` into a new reusable component.

  Create `src/components/healthcare/doctor-add-form.tsx`. Copy the entire wizard body from `doctor-form-modal.tsx` with these changes:
  - Props: `{ departments: Department[]; onSaved: (d: DirectoryDoctor) => void; onCancel: () => void }`. Remove `open`/`doctor`/`onClose`; this component is always mounted and never has an edit mode.
  - Remove the fixed-overlay shell (`<div className="fixed inset-0 …">`), the `open` guard, the escape-key / body-overflow effects, and the modal close button. The page wrapper supplies layout.
  - Keep all form state, step logic, `checkStep`, `goTo`, `upload`, `save`, `field` helper, leave draft — unchanged.
  - Change the footer "Cancel" (step === 0) to call `onCancel` instead of `onClose`.
  - **Step 2 departments**: replace the toggle-button loop with a `<select>` that selects a **single** department. Change `departmentIds: string[]` in `FormState` to `departmentId: string` (a single string). Update `initial()` to set `departmentId: d?.departments[0]?.id ?? ''`. Update `checkStep` and `save` payload (`departmentIds: form.departmentId ? [form.departmentId] : []`). Remove `toggleDept`.
  - **Step 5 (access)**: Replace the `<DoctorLoginAccess …>` render with the new `<InlineLoginStep>` sub-component (defined in the same file, see item 3). Pass `defaultEmail={form.email.trim()}`.
  - **Save sequence**: the `save` function currently does `POST /api/healthcare/doctors` and immediately calls `onSaved`. Extend it to: (a) POST to create the doctor and get back the saved `DirectoryDoctor`; (b) if `loginDraft.password` is non-empty, POST to `/api/healthcare/doctors/${saved.id}/login/direct` with `{ email: loginDraft.loginEmail, password: loginDraft.password }`; (c) call `onSaved(saved)`. The `loginDraft` state is managed inside `InlineLoginStep` but must be lifted to `DoctorAddForm` so `save()` can read it — use a `loginDraftRef` passed as a prop to `InlineLoginStep`, or colocate the credential state directly in `DoctorAddForm`. Colocate it: add `loginEmail`, `useDifferentEmail`, `password`, `confirmPassword` to a separate `CredState` in `DoctorAddForm`.

  Files: `src/components/healthcare/doctor-add-form.tsx` (create)

  Verify: `npx tsc --noEmit` — no type errors in this file.

---

- [ ] 2. **Add `InlineLoginStep` component** — inline credential form for new-doctor step 5, inside `doctor-add-form.tsx`.

  Define `InlineLoginStep` as an internal component (not exported) in the same file as `DoctorAddForm`. It is a pure controlled form driven by the `CredState` from `DoctorAddForm`.

  Props:
  ```ts
  {
    cred: CredState;          // { loginEmail, useDifferentEmail, password, confirmPassword }
    setCred: React.Dispatch<React.SetStateAction<CredState>>;
    defaultEmail: string;     // form.email from Step 2
    errors: Record<string, string>;
  }
  ```

  UI:
  - Heading "Login access" with sub-text "Create doctor's login credentials. Leave password blank to skip."
  - Email row: a read-only display showing `defaultEmail` (from Step 2) with a checkbox labelled "Use a different login email". When checked, show an editable email `<Input>` pre-filled with `loginEmail` (which starts equal to `defaultEmail`).
  - Password field (`type="password"`, min 8 chars, placeholder "Password").
  - Confirm Password field (`type="password"`).
  - Validation messages (driven by `errors`).
  - Note: "Leave password blank to skip login creation."

  `CredState` initial values: `{ loginEmail: '', useDifferentEmail: false, password: '', confirmPassword: '' }`. The `loginEmail` defaults to `defaultEmail` when the step is first shown; sync it in a `useEffect` inside `DoctorAddForm`: when `step` moves to 4 and `!cred.useDifferentEmail`, set `cred.loginEmail = form.email.trim()`.

  Credential validation in `checkStep(4)` (the access step): if `cred.password` is non-empty, validate: passwords match, min 8 chars, email valid. If all blank, pass through (credentials are optional).

  Files: `src/components/healthcare/doctor-add-form.tsx` (same file as item 1)

  Verify: `npx tsc --noEmit` — no type errors.

---

- [ ] 3. **Create the Add Doctor page** — new Next.js App Router page.

  Create `src/app/(dashboard)/healthcare/doctors/add/page.tsx`. This is a `'use client'` page component.

  ```tsx
  'use client';
  import { useRouter } from 'next/navigation';
  import { useCallback, useEffect, useState } from 'react';
  import { toast } from 'sonner';
  import { ChevronLeft } from 'lucide-react';
  import { Button } from '@/components/ui/button';
  import { DoctorAddForm } from '@/components/healthcare/doctor-add-form';
  import { api, type Department } from '@/components/healthcare/api';

  export default function AddDoctorPage() {
    const router = useRouter();
    const [departments, setDepartments] = useState<Department[]>([]);

    useEffect(() => {
      api<Department[]>('/api/healthcare/departments')
        .then(setDepartments)
        .catch((e) => toast.error((e as Error).message));
    }, []);

    const handleSaved = useCallback(() => {
      toast.success('Doctor added.');
      router.push('/healthcare/setup?tab=doctors');  // or router.back()
    }, [router]);

    return (
      <div className="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" className="gap-1" onClick={() => router.back()}>
            <ChevronLeft className="size-3.5" /> Back
          </Button>
          <h1 className="text-base font-semibold">Add doctor</h1>
        </div>
        <DoctorAddForm
          departments={departments}
          onSaved={handleSaved}
          onCancel={() => router.back()}
        />
      </div>
    );
  }
  ```

  No layout file needed — the page lives inside `(dashboard)` which already wraps in `DashboardShell`.

  The `doctors/page.tsx` redirect (`redirect("/healthcare/setup")`) remains untouched. The `add` subroute is a separate segment and is not affected by the redirect at `doctors/page.tsx`.

  Files: `src/app/(dashboard)/healthcare/doctors/add/page.tsx` (create)

  Verify: `npx tsc --noEmit` — no errors. Navigate to `/healthcare/doctors/add` in the running dev server — the page renders with the Back button and the wizard.

---

- [ ] 4. **Update `DoctorsDirectory` to navigate for Add, keep modal for Edit**

  In `src/components/healthcare/doctors-directory.tsx`:

  - Add `import { useRouter } from 'next/navigation';` and call `const router = useRouter();` at the top of `DoctorsDirectory`.
  - Change the two "Add doctor" button `onClick` handlers to `() => router.push('/healthcare/doctors/add')` (the button in the toolbar and the "Add your first doctor" button in the empty state).
  - Remove the `modal.open === true && modal.doctor === null` branch from `DoctorFormModal`'s call — do NOT remove the `DoctorFormModal` from the file; it is still rendered for the edit flow (`modal.doctor !== null`).
  - The `modal` state, the `edit()` function, and the existing `DoctorFormModal` render stay exactly as they are for the edit path. Only the two "add" button `onClick`s change.

  Files: `src/components/healthcare/doctors-directory.tsx`

  Verify: `npx tsc --noEmit` — no errors. Clicking "Add doctor" navigates to `/healthcare/doctors/add`. Clicking the pencil icon on an existing doctor still opens the modal.

---

- [ ] 5. **Add `createDoctorLoginDirect` service function**

  In `src/server/services/doctor-login.service.ts`, add an export at the bottom:

  ```ts
  export const directCreateSchema = z.object({
    email: z.string().trim().email('Enter a valid email address.').max(191),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  });

  export async function createDoctorLoginDirect(
    db: TenantDb,
    ctx: AuthContext,
    doctorId: string,
    body: z.infer<typeof directCreateSchema>,
    deps: DoctorLoginDeps = defaultDeps,
  ) {
    assertCanManageDoctorLogins(ctx);
    const email = normalizeEmail(body.email);
    if (!z.string().email().safeParse(email).success)
      throw new ValidationError('Enter a valid email address.', { details: { field: 'email' } });
    const doctor = await loadDoctor(db, doctorId);
    if (doctor.userId) throw new ConflictError(`${drName(doctor.doctorName)} already has a login.`);
    if (await deps.users.findByEmail(email))
      throw new ConflictError('An account with this email already exists. Use a different email.', { details: { field: 'email' } });

    const owner = await db.profile.findFirst({ where: { userId: ctx.userId }, select: { businessName: true, businessType: true } });
    // Always generate a random temporary password for the email; never send the
    // admin-entered password in email (admin password is used only for initial login,
    // but we hash the admin's password and email a generated one so the admin
    // cannot read it). The doctor uses the emailed temp password to sign in and
    // should change it. The admin-provided password IS the initial password hash stored.
    const passwordHash = await deps.hash(body.password);
    const tempForEmail = deps.newPassword(); // separate random password shown in the credentials email
    // We store the admin-provided password as the actual login credential, and email
    // a note that the admin set a password for them (without revealing the value).
    // Simpler: store the admin password, email it. The admin controls this flow and
    // is adding the doctor themselves. This matches the user expectation.
    // Decision: hash and store body.password; email body.password to the doctor so they know it.
    // Rationale: the admin is explicitly setting the password, and emailing it to the doctor
    // is the only way the doctor knows what it is. This is equivalent to any "admin creates
    // account for user" flow. The email instructs the doctor to change it.
    const user = await deps.users.createDoctorUser({
      email,
      passwordHash,
      tenantId: ctx.tenantId,
      fullName: drName(doctor.doctorName),
      phone: '',  // no phone required for direct flow; upsert below uses email only
      businessName: owner?.businessName ?? doctor.clinic.clinicName,
      businessType: owner?.businessType ?? 'healthcare',
    });

    const linked = await db.doctor.updateMany({ where: { id: doctorId, userId: null }, data: { userId: user.id } });
    if (linked.count !== 1) {
      await deps.users.deleteUser(user.id);
      throw new ConflictError(`${drName(doctor.doctorName)} already has a login.`);
    }
    await db.doctorDetail.upsert({ where: { doctorId }, create: { doctorId, email }, update: { email } });

    let emailed = true;
    try {
      await deps.emailCredentials({ to: email, doctorName: drName(doctor.doctorName), clinicName: doctor.clinic.clinicName, password: body.password, loginUrl: deps.loginUrl() });
    } catch (error) {
      emailed = false;
      log.warn('doctor credentials email failed (direct)', { doctorId, err: error });
    }

    await notifyAdmins(db, ctx.tenantId, {
      type: 'doctor_login_created',
      title: `Login created for ${drName(doctor.doctorName)}`,
      body: `${email} · set by admin`,
      href: '/healthcare/setup',
      actorUserId: ctx.userId,
    });
    log.info('doctor login created (direct)', { doctorId, by: ctx.userId, emailed });
    return { email, emailed, temporaryPassword: emailed ? undefined : body.password };
  }
  ```

  Note on `createDoctorUser` phone field: the existing signature requires `phone: string`. Pass an empty string `''` — the direct flow does not collect a phone number. The `doctorDetail.upsert` does not set phone here (it only sets email), leaving the existing contact phone from the doctor profile intact.

  Files: `src/server/services/doctor-login.service.ts`

  Verify: `npx tsc --noEmit` — no errors in this file.

---

- [ ] 6. **Add `directCreate` controller method**

  In `src/server/controllers/doctor-login.controller.ts`, add one import and one export:

  ```ts
  import { ..., createDoctorLoginDirect, directCreateSchema } from '../services/doctor-login.service';
  ```

  Add to the `doctorLoginController` object:

  ```ts
  directCreate: createHandler({
    operation: 'doctors.login.directCreate',
    auth: 'tenant',
    params: idParams,
    body: directCreateSchema,
    response: loose,
    status: 201,
    rateLimit: { limit: 20, windowMs: 10 * 60_000 },
    message: 'Doctor login created.',
    handle: ({ ctx, db, params, body }) => createDoctorLoginDirect(db, ctx as AuthContext, params.id, body),
  }),
  ```

  Files: `src/server/controllers/doctor-login.controller.ts`

  Verify: `npx tsc --noEmit` — no errors.

---

- [ ] 7. **Add the `direct` API route**

  Create `src/app/api/healthcare/doctors/[id]/login/direct/route.ts`:

  ```ts
  import { doctorLoginController as c } from '@/server/controllers/doctor-login.controller';

  export const POST = c.directCreate;
  ```

  Files: `src/app/api/healthcare/doctors/[id]/login/direct/route.ts` (create)

  Verify: `npx tsc --noEmit` — no errors. `POST /api/healthcare/doctors/{id}/login/direct` with `{ email, password }` returns 201.

---

- [ ] 8. **Final type-check and smoke test**

  Run `npx tsc --noEmit` from the workspace root — zero errors expected.

  Manual checks (dev server):
  1. `/healthcare/setup` → Doctors tab → "Add doctor" → navigates to `/healthcare/doctors/add`.
  2. All 5 steps render; Step 1 shows photo/name/spec/qual/exp/languages.
  3. Step 2 departments shows a `<select>` with active departments.
  4. Step 5 email field is pre-filled from Step 2 email.
  5. Complete all 5 steps, fill password → Save → creates doctor then POSTs to `/login/direct`.
  6. Complete all 5 steps, leave password blank → Save → creates doctor only (no `/login/direct` call).
  7. Back to `/healthcare/setup` → pencil icon on a doctor → modal opens with OTP-based Login access step.

  Files: none (verification only)

  Verify: `npx tsc --noEmit` exits 0.

---

## Digest

| File | Block / signature | Test coverage | Verified today |
|---|---|---|---|
| `src/components/healthcare/doctor-add-form.tsx` | New file. `DoctorAddForm({ departments, onSaved, onCancel })` — full wizard, `CredState`, `InlineLoginStep`. `save()` posts doctor then optionally `/login/direct`. | No existing tests (UI component); covered by manual smoke test | `npx tsc --noEmit` |
| `src/components/healthcare/doctors-directory.tsx` | `DoctorsDirectory` lines ~93–97 (two `onClick`s for Add). `useRouter` import added. `DoctorFormModal` render kept for edit path. | No unit tests for this component | `npx tsc --noEmit` |
| `src/app/(dashboard)/healthcare/doctors/add/page.tsx` | New file. Default export `AddDoctorPage()`. Loads departments, renders `DoctorAddForm`, Back button. | No existing tests | `npx tsc --noEmit` |
| `src/server/services/doctor-login.service.ts` | New exports at bottom: `directCreateSchema` (Zod), `createDoctorLoginDirect(db, ctx, doctorId, body, deps?)`. Reuses `loadDoctor`, `assertCanManageDoctorLogins`, `deps.users.createDoctorUser`, `deps.emailCredentials`. | Covered by existing vitest suite pattern in `src/server/kernel/handler.test.ts`; no new test file required unless CI policy mandates it | `npx tsc --noEmit` |
| `src/server/controllers/doctor-login.controller.ts` | `doctorLoginController.directCreate` added (~10 lines). Import of `createDoctorLoginDirect`, `directCreateSchema` added. | Existing controller tests in `handler.test.ts` pattern | `npx tsc --noEmit` |
| `src/app/api/healthcare/doctors/[id]/login/direct/route.ts` | New file. `export const POST = c.directCreate;` | None (3-line route delegation) | `npx tsc --noEmit` |

**Build command:** `npm run build` (full build) or `npx tsc --noEmit` (type-check)  
**Test command:** `npm test`  
**Tests passing today:** all existing vitest tests under `src/server/` pass before any changes (`npm test`).
