/**
 * The clinic's medicines list (MedicineCatalog).
 *
 * Doctors and the clinic admin add the medicines they stock — many clinics
 * buy from fixed vendors — and link each one to the diagnoses or conditions
 * it is used for. The AI prescription draft (suggestFromComplaint) reads
 * this list and suggests only medicines whose linked conditions match the
 * diagnosis (see `formularyForPrompt` / `matchFormulary`).
 *
 * Rows with source "prescribed" are remembered automatically from finalized
 * prescriptions; they have no conditions until a doctor links some.
 */

import { z } from 'zod';

import type { Prisma } from '@prisma/client';

import { ConflictError, getLogger, NotFoundError, type AuthContext, type TenantDb } from '../kernel';
import { assertClinical } from './consultation.service';

const log = getLogger('medicine-list');

const text = (max: number) => z.string().trim().max(max).nullable().optional();

export const medicineSchema = z.object({
  name: z.string().trim().min(2, 'Enter the medicine name.').max(160),
  genericName: text(160),
  brandName: text(160),
  strength: text(60),
  form: text(40),
  manufacturer: text(160),
  vendor: text(160),
  units: text(60),
  conditions: z.array(z.string().trim().min(2).max(80)).max(30, 'Link at most 30 conditions.').default([]),
  defaultDosage: text(60),
  defaultFrequency: text(60),
  defaultDuration: text(60),
  notes: text(1000),
  isActive: z.boolean().optional(),
});
export const medicineUpdateSchema = medicineSchema.partial();
export type MedicineInput = z.infer<typeof medicineSchema>;

export const medicineListSchema = z.object({
  search: z.string().trim().max(100).optional(),
  condition: z.string().trim().max(80).optional(),
  status: z.enum(['active', 'inactive', 'all']).default('all'),
  /** linked = has at least one condition (used by AI); unlinked = none yet. */
  link: z.enum(['linked', 'unlinked', 'all']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(200).default(50),
});

const SELECT = {
  id: true,
  name: true,
  genericName: true,
  brandName: true,
  strength: true,
  form: true,
  manufacturer: true,
  vendor: true,
  units: true,
  conditions: true,
  defaultDosage: true,
  defaultFrequency: true,
  defaultDuration: true,
  notes: true,
  source: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

type CatalogRow = Prisma.MedicineCatalogGetPayload<{ select: typeof SELECT }>;

/** Trimmed, single-spaced, de-duplicated (case-insensitive), first letter upper-case. */
export function normalizeConditions(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of list) {
    if (typeof v !== 'string') continue;
    const s = v.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (s.length < 2) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s.charAt(0).toUpperCase() + s.slice(1));
  }
  return out.slice(0, 30);
}

const blankToNull = (v: string | null | undefined) => (v === undefined ? undefined : v?.trim() ? v.trim() : null);

function toData(body: Partial<MedicineInput>) {
  const data: Record<string, unknown> = {};
  for (const k of ['genericName', 'brandName', 'strength', 'form', 'manufacturer', 'vendor', 'units', 'defaultDosage', 'defaultFrequency', 'defaultDuration', 'notes'] as const) {
    const v = blankToNull(body[k]);
    if (v !== undefined) data[k] = v;
  }
  if (body.name !== undefined) data.name = body.name.trim();
  if (body.conditions !== undefined) data.conditions = normalizeConditions(body.conditions);
  if (body.isActive !== undefined) data.isActive = body.isActive;
  return data;
}

function toDto(r: CatalogRow) {
  return { ...r, conditions: normalizeConditions(r.conditions), createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() };
}
export type MedicineDto = ReturnType<typeof toDto>;

const haystack = (r: CatalogRow) => [r.name, r.genericName, r.brandName, r.strength, r.form, r.manufacturer, r.vendor, r.notes, ...normalizeConditions(r.conditions)].filter(Boolean).join(' ').toLowerCase();

/** The full list with filters (a clinic's list is small: filtered in memory). */
export async function listMedicines(db: TenantDb, q: z.infer<typeof medicineListSchema>) {
  const rows = await db.medicineCatalog.findMany({ orderBy: { name: 'asc' }, take: 5000, select: SELECT });
  const allConditions = new Map<string, string>();
  for (const r of rows) for (const c of normalizeConditions(r.conditions)) if (!allConditions.has(c.toLowerCase())) allConditions.set(c.toLowerCase(), c);

  const search = q.search?.toLowerCase();
  const condition = q.condition?.toLowerCase();
  const filtered = rows.filter((r) => {
    const conds = normalizeConditions(r.conditions);
    if (q.status === 'active' && !r.isActive) return false;
    if (q.status === 'inactive' && r.isActive) return false;
    if (q.link === 'linked' && !conds.length) return false;
    if (q.link === 'unlinked' && conds.length) return false;
    if (condition && !conds.some((c) => c.toLowerCase() === condition)) return false;
    if (search && !haystack(r).includes(search)) return false;
    return true;
  });
  const total = filtered.length;
  return {
    items: filtered.slice((q.page - 1) * q.pageSize, q.page * q.pageSize).map(toDto),
    pagination: { page: q.page, pageSize: q.pageSize, total, totalPages: Math.max(1, Math.ceil(total / q.pageSize)) },
    stats: {
      total: rows.length,
      active: rows.filter((r) => r.isActive).length,
      linked: rows.filter((r) => r.isActive && normalizeConditions(r.conditions).length > 0).length,
      unlinked: rows.filter((r) => normalizeConditions(r.conditions).length === 0).length,
    },
    conditions: [...allConditions.values()].sort((a, b) => a.localeCompare(b)),
  };
}

export async function createMedicine(db: TenantDb, ctx: AuthContext, body: MedicineInput) {
  assertClinical(ctx);
  const name = body.name.trim();
  const strength = blankToNull(body.strength) ?? null;
  // MySQL's default collation compares case-insensitively.
  const existing = await db.medicineCatalog.findFirst({ where: { name, strength }, select: { id: true, source: true } });
  if (existing && existing.source !== 'prescribed') throw new ConflictError(`${name}${strength ? ` ${strength}` : ''} is already in your medicines list.`);
  const data = { ...toData(body), name, strength, source: 'manual', isActive: body.isActive ?? true };
  const row = existing
    ? // A medicine remembered from a prescription becomes the clinic's own entry.
      await db.medicineCatalog.update({ where: { id: existing.id }, data: data as never, select: SELECT })
    : await db.medicineCatalog.create({ data: { ...data, tenantId: ctx.tenantId, createdBy: ctx.userId } as never, select: SELECT });
  log.info('medicine.created', { id: row.id, by: ctx.userId });
  return toDto(row);
}

export async function updateMedicine(db: TenantDb, ctx: AuthContext, id: string, body: Partial<MedicineInput>) {
  assertClinical(ctx);
  const current = await db.medicineCatalog.findFirst({ where: { id }, select: { id: true, name: true, strength: true } });
  if (!current) throw new NotFoundError('Medicine');
  const data = toData(body);
  const name = (data.name as string | undefined) ?? current.name;
  const strength = 'strength' in data ? (data.strength as string | null) : current.strength;
  if (name !== current.name || strength !== current.strength) {
    const clash = await db.medicineCatalog.findFirst({ where: { name, strength, NOT: { id } }, select: { id: true } });
    if (clash) throw new ConflictError(`${name}${strength ? ` ${strength}` : ''} is already in your medicines list.`);
  }
  // Editing a remembered medicine makes it the clinic's own entry.
  await db.medicineCatalog.updateMany({ where: { id }, data: { ...data, source: 'manual' } as never });
  const row = await db.medicineCatalog.findFirst({ where: { id }, select: SELECT });
  return toDto(row!);
}

export async function deleteMedicines(db: TenantDb, ctx: AuthContext, ids: string[]) {
  assertClinical(ctx);
  const res = await db.medicineCatalog.deleteMany({ where: { id: { in: ids } } });
  if (!res.count) throw new NotFoundError('Medicine');
  log.info('medicine.deleted', { count: res.count, by: ctx.userId });
  return { deleted: res.count };
}

// ── AI prescription draft ────────────────────────────────────────────

export interface FormularyItem {
  ref: string;
  id: string;
  name: string;
  genericName: string | null;
  brandName: string | null;
  strength: string | null;
  form: string | null;
  conditions: string[];
  defaultDosage: string | null;
  defaultFrequency: string | null;
  defaultDuration: string | null;
}

/** Active medicines linked to at least one condition: the only ones the AI may suggest. */
export async function loadFormulary(db: TenantDb, limit = 300): Promise<FormularyItem[]> {
  const rows = await db.medicineCatalog.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    take: 2000,
    select: { id: true, name: true, genericName: true, brandName: true, strength: true, form: true, conditions: true, defaultDosage: true, defaultFrequency: true, defaultDuration: true },
  });
  return rows
    .map((r) => ({ ...r, conditions: normalizeConditions(r.conditions) }))
    .filter((r) => r.conditions.length > 0)
    .slice(0, limit)
    .map((r, i) => ({ ref: `M${i + 1}`, ...r }));
}

/** One line per medicine for the prompt. */
export function formularyForPrompt(items: FormularyItem[]): string {
  return items
    .map((m) => {
      const label = [m.name, m.strength, m.form && `(${m.form})`].filter(Boolean).join(' ');
      const generic = m.genericName && m.genericName.toLowerCase() !== m.name.toLowerCase() ? ` [generic: ${m.genericName}]` : '';
      const usual = [m.defaultDosage, m.defaultFrequency, m.defaultDuration].filter(Boolean).join(', ');
      return `${m.ref}: ${label}${generic} | used for: ${m.conditions.join('; ')}${usual ? ` | usual: ${usual}` : ''}`;
    })
    .join('\n');
}

/**
 * Keeps only medicines the model picked from the clinic's list (by `ref`)
 * and replaces their name, generic name and strength with the list's own
 * values, so the draft can never carry a medicine the clinic did not add.
 * The usual dose/frequency/duration fill gaps the model left.
 */
export function matchFormulary(medicines: unknown, items: FormularyItem[]): { medicines: Array<Record<string, unknown>>; dropped: number; matched: Array<{ name: string; conditions: string[] }> } {
  const byRef = new Map(items.map((m) => [m.ref.toUpperCase(), m]));
  const list = Array.isArray(medicines) ? medicines : [];
  const out: Array<Record<string, unknown>> = [];
  const matched: Array<{ name: string; conditions: string[] }> = [];
  const used = new Set<string>();
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const m = raw as Record<string, unknown>;
    const ref = typeof m.ref === 'string' ? m.ref.trim().toUpperCase() : '';
    const item = byRef.get(ref);
    if (!item || used.has(item.id)) continue;
    used.add(item.id);
    const str = (k: string) => (typeof m[k] === 'string' && (m[k] as string).trim() ? (m[k] as string).trim() : undefined);
    out.push({
      ...m,
      name: item.name,
      genericName: item.genericName ?? undefined,
      brandName: item.brandName ?? undefined,
      strength: item.strength ?? undefined,
      dosage: str('dosage') ?? item.defaultDosage ?? undefined,
      frequency: str('frequency') ?? item.defaultFrequency ?? undefined,
      duration: str('duration') ?? item.defaultDuration ?? undefined,
    });
    matched.push({ name: [item.name, item.strength].filter(Boolean).join(' '), conditions: item.conditions });
  }
  return { medicines: out, dropped: list.length - out.length, matched };
}
