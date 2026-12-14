'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, ChevronLeft, ChevronRight, Link2, Loader2, Pencil, Pill, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { ExportMenu } from '@/components/export/export-menu';
import { useAccess } from '@/hooks/use-auth';
import { api } from '@/lib/campaigns/api';
import { exportTable, fileDate, type ExportFormat } from '@/lib/export/table-export';

interface Medicine {
  id: string;
  name: string;
  genericName: string | null;
  brandName: string | null;
  strength: string | null;
  form: string | null;
  manufacturer: string | null;
  vendor: string | null;
  units: string | null;
  conditions: string[];
  defaultDosage: string | null;
  defaultFrequency: string | null;
  defaultDuration: string | null;
  notes: string | null;
  source: 'manual' | 'prescribed' | string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
interface Data {
  items: Medicine[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  stats: { total: number; active: number; linked: number; unlinked: number };
  conditions: string[];
}

const FORMS = ['Tablet', 'Capsule', 'Syrup', 'Suspension', 'Injection', 'Drops', 'Ointment', 'Cream', 'Gel', 'Inhaler', 'Sachet', 'Spray', 'Lotion', 'Powder'];
const FREQUENCIES = ['Once daily', 'Twice daily', 'Thrice daily', 'Four times daily', '1-0-1', '1-1-1', '0-0-1', '1-0-0', 'SOS', 'At bedtime'];
const selectCls = 'h-8 rounded-lg border border-input bg-background px-2.5 text-[13px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40';
const label = (m: Pick<Medicine, 'name' | 'strength'>) => [m.name, m.strength].filter(Boolean).join(' ');
const usual = (m: Medicine) => [m.defaultDosage, m.defaultFrequency, m.defaultDuration].filter(Boolean).join(' · ');

export default function MedicinesPage() {
  const { isStaff } = useAccess();
  const canEdit = !isStaff;
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [condition, setCondition] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [link, setLink] = useState<'all' | 'linked' | 'unlinked'>('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Medicine | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Medicine | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(1), [debounced, condition, status, link]);

  const query = useCallback(
    (p: number, size: number) => {
      const q = new URLSearchParams({ page: String(p), pageSize: String(size), status, link });
      if (debounced) q.set('search', debounced);
      if (condition) q.set('condition', condition);
      return q;
    },
    [debounced, condition, status, link],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData((await api<Data>(`/api/healthcare/medicines/library?${query(page, 50)}`)).data);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);
  useEffect(() => {
    void load();
  }, [load]);

  const toggleActive = async (m: Medicine) => {
    setToggling(m.id);
    try {
      await api(`/api/healthcare/medicines/${m.id}`, { method: 'PATCH', json: { isActive: !m.isActive } });
      toast.success(`${label(m)} ${m.isActive ? 'turned off: AI will not suggest it' : 'turned on'}.`);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setToggling(null);
    }
  };

  const runExport = async (format: ExportFormat) => {
    const all = (await api<Data>(`/api/healthcare/medicines/library?${query(1, 200)}`)).data;
    let items = all.items;
    for (let p = 2; p <= all.pagination.totalPages && p <= 25; p++) items = items.concat((await api<Data>(`/api/healthcare/medicines/library?${query(p, 200)}`)).data.items);
    if (!items.length) throw new Error('Nothing to export for these filters.');
    await exportTable(
      {
        title: 'Medicines list',
        subtitle: `${items.length} medicine${items.length === 1 ? '' : 's'}${condition ? ` · used for ${condition}` : ''}`,
        columns: [
          { header: 'Medicine', width: 1.5 }, { header: 'Generic name', width: 1.2 }, { header: 'Form', width: 0.7 }, { header: 'Used for', width: 1.8 },
          { header: 'Usual dose', width: 1.3 }, { header: 'Vendor', width: 1 }, { header: 'Manufacturer', width: 1 }, { header: 'Status', width: 0.6 },
        ],
        rows: items.map((m) => [label(m), m.genericName ?? '', m.form ?? '', m.conditions.join(', '), usual(m), m.vendor ?? '', m.manufacturer ?? '', m.isActive ? 'Active' : 'Off']),
        fileName: `medicines-${fileDate()}`,
      },
      format,
    );
  };

  const rows = data?.items ?? [];
  const filters = Boolean(debounced || condition || status !== 'all' || link !== 'all');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Medicines</h1>
          <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">Your clinic&apos;s own medicines list. Link each medicine to the diagnoses it is used for: the AI prescription draft suggests only medicines from this list that match the diagnosis.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportMenu onExport={runExport} disabled={!data?.stats.total} />
          {canEdit && <Button size="sm" className="gap-1.5" onClick={() => setEditing('new')}><Plus className="size-3.5" /> Add medicine</Button>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          { label: 'Medicines', value: data?.stats.total, icon: Pill, onClick: () => { setStatus('all'); setLink('all'); } },
          { label: 'Active', value: data?.stats.active, icon: Check, onClick: () => setStatus('active') },
          { label: 'Used by AI', value: data?.stats.linked, icon: Sparkles, onClick: () => { setStatus('active'); setLink('linked'); } },
          { label: 'Need conditions', value: data?.stats.unlinked, icon: Link2, onClick: () => { setStatus('all'); setLink('unlinked'); } },
        ].map((s) => (
          <button key={s.label} type="button" onClick={s.onClick} className="rounded-xl border border-border/70 bg-card px-3 py-2.5 text-left transition-colors hover:border-primary/40">
            <div className="flex items-center justify-between">
              <p className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{s.label}</p>
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><s.icon className="size-3.5" /></span>
            </div>
            <p className="mt-1 text-xl font-bold leading-tight tabular-nums">{s.value === undefined ? '—' : s.value.toLocaleString()}</p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-border/70 bg-card p-1" role="tablist" aria-label="Status">
          {(['all', 'active', 'inactive'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={status === t} onClick={() => setStatus(t)} className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${status === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}>{t === 'inactive' ? 'Off' : t}</button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Medicine, generic, vendor, condition…" className="h-8 pl-8 pr-8 text-[13px] md:text-[13px]" aria-label="Search medicines" />
          {search && <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Clear search"><X className="size-3.5" /></button>}
        </div>
        <select aria-label="Used for" className={selectCls} value={condition} onChange={(e) => setCondition(e.target.value)}>
          <option value="">Any condition</option>
          {data?.conditions.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Linked to conditions" className={selectCls} value={link} onChange={(e) => setLink(e.target.value as typeof link)}>
          <option value="all">Linked or not</option>
          <option value="linked">Linked to conditions</option>
          <option value="unlinked">Not linked yet</option>
        </select>
        {filters && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => { setSearch(''); setCondition(''); setStatus('all'); setLink('all'); }}>Clear filters</Button>}
        <p className="ml-auto text-[11px] text-muted-foreground">{(data?.pagination.total ?? 0).toLocaleString()} {filters ? 'matching' : 'medicines'}</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] table-fixed text-[13px]">
            <colgroup>
              <col className="w-[24%]" />
              <col className="w-[28%]" />
              <col className="w-[16%]" />
              <col className="w-[14%]" />
              <col className="w-[8%]" />
              <col className="w-[96px]" />
            </colgroup>
            <thead className="border-b border-border bg-muted/50 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2">Medicine</th>
                <th className="px-3 py-2">Used for</th>
                <th className="px-3 py-2">Usual dose</th>
                <th className="px-3 py-2">Vendor</th>
                <th className="px-3 py-2">Active</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {loading && rows.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => <tr key={i}><td colSpan={6} className="px-4 py-3"><div className="h-9 animate-pulse rounded-lg bg-muted/70" /></td></tr>)
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <Pill className="mx-auto size-9 text-muted-foreground/60" />
                    <p className="mt-3 text-sm font-medium">{filters ? 'No medicines match these filters' : 'No medicines yet'}</p>
                    <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">{filters ? 'Try a different search or filter.' : 'Add the medicines your clinic prescribes and link each to the conditions it treats. The AI prescription draft then suggests only these.'}</p>
                    {!filters && canEdit && <Button size="sm" className="mt-4 gap-1.5" onClick={() => setEditing('new')}><Plus className="size-3.5" /> Add medicine</Button>}
                  </td>
                </tr>
              ) : (
                rows.map((m) => (
                  <tr key={m.id} className={`transition-colors hover:bg-muted/40 ${loading ? 'opacity-60' : ''} ${m.isActive ? '' : 'text-muted-foreground'}`}>
                    <td className="px-4 py-2.5 align-top">
                      <p className="flex items-center gap-1.5 font-medium">
                        <span className="truncate">{label(m)}</span>
                        {m.form && <span className="shrink-0 rounded bg-muted px-1.5 py-px text-[10px] font-normal text-muted-foreground">{m.form}</span>}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {[m.genericName && m.genericName.toLowerCase() !== m.name.toLowerCase() && m.genericName, m.manufacturer].filter(Boolean).join(' · ') || (m.source === 'prescribed' ? 'Remembered from a prescription' : '—')}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      {m.conditions.length ? (
                        <div className="flex flex-wrap gap-1">
                          {m.conditions.map((c) => (
                            <button key={c} type="button" onClick={() => setCondition(c)} title={`Show medicines used for ${c}`} className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/15">{c}</button>
                          ))}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">Not linked: AI won&apos;t suggest it</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top text-[12px]">{usual(m) || <span className="text-muted-foreground">—</span>}</td>
                    <td className="px-3 py-2.5 align-top"><p className="truncate text-[12px]">{m.vendor || <span className="text-muted-foreground">—</span>}</p></td>
                    <td className="px-3 py-2.5 align-top">
                      {toggling === m.id ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : <Switch checked={m.isActive} disabled={!canEdit} onCheckedChange={() => void toggleActive(m)} aria-label={`${label(m)} active`} />}
                    </td>
                    <td className="px-3 py-2.5 text-right align-top">
                      {canEdit && (
                        <div className="inline-flex gap-0.5">
                          <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-primary" title="Edit" aria-label={`Edit ${label(m)}`} onClick={() => setEditing(m)}><Pencil className="size-3.5" /></Button>
                          <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="Delete" aria-label={`Delete ${label(m)}`} onClick={() => setDeleting(m)}><Trash2 className="size-3.5" /></Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border/70 px-4 py-2 text-[11px] text-muted-foreground">
          <span>{(data?.pagination.total ?? 0).toLocaleString()} medicines</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="size-3.5" /></Button>
            <span className="px-2 tabular-nums">Page {page} of {data?.pagination.totalPages ?? 1}</span>
            <Button variant="outline" size="icon-sm" disabled={page >= (data?.pagination.totalPages ?? 1)} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="size-3.5" /></Button>
          </div>
        </div>
      </div>

      {editing && <MedicineDialog medicine={editing === 'new' ? null : editing} knownConditions={data?.conditions ?? []} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await load(); }} />}

      <ConfirmationDialog
        isOpen={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this medicine?"
        description="It is removed from your medicines list and the AI will no longer suggest it."
        details={deleting ? <span className="font-semibold">{label(deleting)}</span> : null}
        notes={['Prescriptions already issued keep the medicine.', 'To pause it instead, turn it off.']}
        confirmText="Delete"
        variant="destructive"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await api(`/api/healthcare/medicines/${deleting.id}`, { method: 'DELETE' });
            toast.success(`${label(deleting)} deleted.`);
          } catch (e) {
            toast.error((e as Error).message);
            throw e;
          }
          setDeleting(null);
          await load();
        }}
      />
    </div>
  );
}

// ── add / edit ───────────────────────────────────────────────────────

function ConditionsInput({ value, onChange, known }: { value: string[]; onChange: (v: string[]) => void; known: string[] }) {
  const [draft, setDraft] = useState('');
  const add = (raw: string) => {
    const parts = raw.split(/[,;\n]/).map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s.length >= 2);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) if (!next.some((c) => c.toLowerCase() === p.toLowerCase())) next.push(p.charAt(0).toUpperCase() + p.slice(1));
    onChange(next.slice(0, 30));
    setDraft('');
  };
  const suggestions = known.filter((k) => !value.some((v) => v.toLowerCase() === k.toLowerCase()) && (!draft || k.toLowerCase().includes(draft.toLowerCase()))).slice(0, 8);
  return (
    <div className="space-y-1.5">
      <div className="flex min-h-9 flex-wrap items-center gap-1 rounded-lg border border-input bg-background px-1.5 py-1 focus-within:ring-2 focus-within:ring-ring/40">
        {value.map((c) => (
          <span key={c} className="inline-flex items-center gap-1 rounded-full bg-primary/10 py-0.5 pl-2 pr-1 text-[12px] font-medium text-primary">
            {c}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== c))} aria-label={`Remove ${c}`} className="rounded-full p-0.5 hover:bg-primary/20"><X className="size-3" /></button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => (/[,;]/.test(e.target.value) ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(draft);
            } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => draft.trim() && add(draft)}
          placeholder={value.length ? 'Add another…' : 'e.g. Fever, Viral fever, Body ache'}
          aria-label="Add a diagnosis or condition"
          className="h-6 min-w-[140px] flex-1 bg-transparent px-1 text-[13px] outline-none"
        />
      </div>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-muted-foreground">Used in your list:</span>
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary/50 hover:text-primary">+ {s}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function MedicineDialog({ medicine, knownConditions, onClose, onSaved }: { medicine: Medicine | null; knownConditions: string[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    name: medicine?.name ?? '',
    strength: medicine?.strength ?? '',
    form: medicine?.form ?? '',
    genericName: medicine?.genericName ?? '',
    brandName: medicine?.brandName ?? '',
    manufacturer: medicine?.manufacturer ?? '',
    vendor: medicine?.vendor ?? '',
    defaultDosage: medicine?.defaultDosage ?? '',
    defaultFrequency: medicine?.defaultFrequency ?? '',
    defaultDuration: medicine?.defaultDuration ?? '',
    notes: medicine?.notes ?? '',
  });
  const [conditions, setConditions] = useState<string[]>(medicine?.conditions ?? []);
  const [isActive, setIsActive] = useState(medicine?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    if (f.name.trim().length < 2) return toast.error('Enter the medicine name.');
    setSaving(true);
    try {
      const json = { ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null])), name: f.name.trim(), conditions, isActive };
      if (medicine) await api(`/api/healthcare/medicines/${medicine.id}`, { method: 'PATCH', json });
      else await api('/api/healthcare/medicines', { method: 'POST', json });
      toast.success(medicine ? 'Medicine saved.' : `${f.name.trim()} added to your medicines list.`);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={medicine ? 'Edit medicine' : 'Add medicine'} onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-popover text-popover-foreground shadow-2xl ring-1 ring-foreground/10 sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-[15px] font-semibold">{medicine ? `Edit ${label(medicine)}` : 'Add medicine'}</h2>
          <Button size="icon-sm" variant="ghost" aria-label="Close" onClick={onClose} disabled={saving}><X className="size-4" /></Button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <div className="space-y-1.5 sm:col-span-3"><Label>Medicine name *</Label><Input autoFocus value={f.name} onChange={set('name')} maxLength={160} placeholder="e.g. Paracetamol" /></div>
            <div className="space-y-1.5 sm:col-span-1"><Label>Strength</Label><Input value={f.strength} onChange={set('strength')} maxLength={60} placeholder="650 mg" /></div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Form</Label>
              <Input value={f.form} onChange={set('form')} maxLength={40} list="medicine-forms" placeholder="Tablet" />
              <datalist id="medicine-forms">{FORMS.map((x) => <option key={x} value={x} />)}</datalist>
            </div>
            <div className="space-y-1.5 sm:col-span-3"><Label>Generic name</Label><Input value={f.genericName} onChange={set('genericName')} maxLength={160} placeholder="e.g. Acetaminophen" /></div>
            <div className="space-y-1.5 sm:col-span-3"><Label>Brand name</Label><Input value={f.brandName} onChange={set('brandName')} maxLength={160} placeholder="e.g. Dolo 650" /></div>
          </div>

          <div className="space-y-1.5">
            <Label>Used for (diagnoses or conditions)</Label>
            <ConditionsInput value={conditions} onChange={setConditions} known={knownConditions} />
            <p className="text-[11px] text-muted-foreground">Press Enter or type a comma after each. The AI prescription draft suggests this medicine only when the diagnosis matches one of these.</p>
          </div>

          <div>
            <p className="mb-2 text-[13px] font-medium">Usual dose <span className="font-normal text-muted-foreground">(used by the AI draft)</span></p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5"><Label className="text-xs">Dose</Label><Input value={f.defaultDosage} onChange={set('defaultDosage')} maxLength={60} placeholder="1 tablet" /></div>
              <div className="space-y-1.5">
                <Label className="text-xs">Frequency</Label>
                <Input value={f.defaultFrequency} onChange={set('defaultFrequency')} maxLength={60} list="medicine-frequencies" placeholder="Twice daily" />
                <datalist id="medicine-frequencies">{FREQUENCIES.map((x) => <option key={x} value={x} />)}</datalist>
              </div>
              <div className="space-y-1.5"><Label className="text-xs">Duration</Label><Input value={f.defaultDuration} onChange={set('defaultDuration')} maxLength={60} placeholder="5 days" /></div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Vendor / supplier</Label><Input value={f.vendor} onChange={set('vendor')} maxLength={160} placeholder="Who you buy it from" /></div>
            <div className="space-y-1.5"><Label>Manufacturer</Label><Input value={f.manufacturer} onChange={set('manufacturer')} maxLength={160} placeholder="e.g. Micro Labs" /></div>
          </div>
          <div className="space-y-1.5"><Label>Notes</Label><Textarea rows={2} value={f.notes} onChange={set('notes')} maxLength={1000} placeholder="Storage, cautions, substitutes…" /></div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={isActive} onCheckedChange={setIsActive} aria-label="Active" />
            Active <span className="text-xs text-muted-foreground">(turned off, the AI never suggests it)</span>
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-border bg-muted/40 px-5 py-3">
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving || f.name.trim().length < 2} className="gap-1.5">{saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {medicine ? 'Save changes' : 'Add medicine'}</Button>
        </div>
      </div>
    </div>
  );
}
