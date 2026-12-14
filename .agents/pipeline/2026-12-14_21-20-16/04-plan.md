# Implementation Plan

> **Source:** design at `02-design.md` (round 2, findings 1–7 addressed).  
> **Scope:** two targeted code fixes + TypeScript gate. No new files; no other page changes.

---

- [x] 1. Guard the `setInterval` in `OrderTracker` so polling stops once the order becomes inactive.

      In `src/components/restaurant/guest/order-tracker.tsx`, replace the unconditional `setInterval` `useEffect` (the second `useEffect`, lines ~71-74) with one that returns early when `data?.order.active` is falsy, and add `data?.order.active` to the dependency array.

      **Before:**
      ```ts
      useEffect(() => {
        const t = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 8_000);
        return () => window.clearInterval(t);
      }, [load]);
      ```

      **After:**
      ```ts
      useEffect(() => {
        if (!data?.order.active) return;
        const t = window.setInterval(
          () => { if (document.visibilityState === 'visible') void load(); },
          8_000,
        );
        return () => window.clearInterval(t);
      }, [load, data?.order.active]);
      ```

      Files: `src/components/restaurant/guest/order-tracker.tsx`

      Verify: `npm run typecheck` — zero errors in `src/components/restaurant/guest/order-tracker.tsx`.

---

- [x] 2. Pass `restaurantName` to `OrderDetailDialog` in the Live Orders page.

      In `src/app/(dashboard)/[businessSegment]/(restaurant)/orders/page.tsx`, make three additions:

      1. Add `import { useAuth } from "@/hooks/use-auth";` alongside the existing imports at the top of the file.
      2. Add `const { profile } = useAuth();` as the first line inside `LiveOrdersPage`, after the existing `useState` declarations.
      3. On the `<OrderDetailDialog …>` JSX element (near the bottom of the file, after the `<LoadState>` block), add the `restaurantName` prop:
         ```tsx
         <OrderDetailDialog
           order={viewing}
           currency={currency}
           restaurantName={profile?.business_name ?? "Restaurant"}
           onClose={() => setViewing(null)}
           onChanged={replace}
         />
         ```

      Files: `src/app/(dashboard)/[businessSegment]/(restaurant)/orders/page.tsx`

      Verify: `npm run typecheck` — zero errors; confirm `printBill` now receives the actual business name when the dialog prints.

---

- [x] 3. Run the full TypeScript gate and confirm zero errors across all restaurant and guest files.

      Run `npm run typecheck` (which executes `tsc --noEmit`). The check must report zero errors in:
      - `src/app/(dashboard)/[businessSegment]/(restaurant)/`
      - `src/components/restaurant/`
      - `src/app/dine/`

      If any type error surfaces outside these two fix files, apply the minimum targeted fix (a type annotation or a non-null assertion where the value is guaranteed by runtime guard) in the offending restaurant/dine file only.

      Files: whichever file(s) `tsc --noEmit` reports an error in (expected: none beyond the two files above)

      Verify: `npm run typecheck` exits with code 0.

---

## Digest

| File | Block to change | Covers |
|---|---|---|
| `src/components/restaurant/guest/order-tracker.tsx` | Second `useEffect` (lines ~71-74): the unconditional `setInterval` body and its `[load]` dep array | Item 1 — polling guard |
| `src/app/(dashboard)/[businessSegment]/(restaurant)/orders/page.tsx` | (a) import list at top; (b) first line of `LiveOrdersPage` function body; (c) `<OrderDetailDialog>` JSX near line ~169 | Item 2 — `restaurantName` prop |

**Build command:** `npm run build`  
**Type-check command:** `npm run typecheck` (`tsc --noEmit`)  
**Test command:** `npm test` (`vitest run`)

**Files that must not be touched:** `src/components/layout/sidebar.tsx`, `src/app/(dashboard)/layout.tsx`, `src/app/(dashboard)/dashboard-shell.tsx`, `src/app/(dashboard)/healthcare/**`, `prisma/schema.prisma`, `src/lib/business/terminology.ts`, any non-restaurant dashboard page.

**Verified today:** both fix target files exist and contain the exact code shown above. `useAuth` is at `src/hooks/use-auth.tsx` and exports `profile: Profile | null` where `Profile.business_name: string | null`. `OrderDetailDialog` accepts `restaurantName?: string` (optional). No existing tests cover these components (`npm test` runs vitest; no vitest spec files reference `order-tracker` or `orders/page`).
