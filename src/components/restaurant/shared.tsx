'use client';

/**
 * Restaurant module: client helpers shared by the restaurant dashboard pages.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { getSocket } from '@/lib/socket';
import { DIET_LABEL, ORDER_STATUS_LABEL, type DietType, type OrderStatus } from '@/lib/restaurant/constants';
import { formatMoney } from '@/lib/restaurant/pricing';
import { cn } from '@/lib/utils';
import type { Settings } from './types';

export const inputCls = 'h-8 text-[13px] md:text-[13px]';
export const selectCls = 'h-8 rounded-lg border border-input bg-background px-2.5 text-[13px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40';

/** Calls a restaurant API and returns `data`, throwing the server's message on failure. */
export async function rApi<T = unknown>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(`/api/restaurant${path}`, {
    cache: 'no-store',
    ...rest,
    headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(rest.headers ?? {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const field = body?.error?.details?.[0]?.message ?? body?.error?.issues?.[0]?.message;
    throw new Error(field || body?.message || 'Something went wrong. Please try again.');
  }
  return body.data as T;
}

/** Runs `onChange` when the restaurant's orders, requests, tables or menu change (socket.io). */
export function useRestaurantLive(onChange: (e: { kind: string; event?: string; status?: string }) => void, kinds?: string[]) {
  const { profile } = useAuth();
  const tenantId = (profile as { tenant_id?: string } | null)?.tenant_id;
  const ref = useRef(onChange);
  useEffect(() => { ref.current = onChange; });
  const kindsKey = kinds?.join(',') ?? '';
  useEffect(() => {
    if (!tenantId) return;
    const socket = getSocket();
    const join = () => socket.emit('join-tenant', tenantId);
    const allowed = kindsKey ? kindsKey.split(',') : null;
    const handler = (e: { kind: string; event?: string; status?: string }) => { if (!allowed || allowed.includes(e.kind)) ref.current(e); };
    if (!socket.connected) socket.connect();
    else join();
    socket.on('connect', join);
    socket.on('restaurant:changed', handler);
    return () => {
      socket.off('connect', join);
      socket.off('restaurant:changed', handler);
    };
  }, [tenantId, kindsKey]);
}

/**
 * Loads a restaurant endpoint, reloads it on live changes of the given kinds
 * (debounced) and every `pollMs` as a fallback while the tab is visible.
 */
export function useRestaurantData<T>(path: string | null, opts: { kinds?: string[]; pollMs?: number } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const timer = useRef<number | null>(null);
  const latest = useRef(0);
  const loadedPath = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (!path) return;
    // Only the newest request may update the page: a slow answer for the
    // previous tab or filter must not replace the current one.
    const id = ++latest.current;
    try {
      const next = await rApi<T>(path);
      if (id !== latest.current) return;
      loadedPath.current = path;
      setData(next);
      setError(null);
    } catch (e) {
      if (id !== latest.current) return;
      // Keep showing data through a failed refresh, but never another filter's data.
      if (loadedPath.current !== path) setData(null);
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [path]);

  useEffect(() => { setLoading(true); void load(); }, [load]);
  useEffect(() => {
    const ms = opts.pollMs ?? 60_000;
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, ms);
    return () => window.clearInterval(t);
  }, [load, opts.pollMs]);
  useRestaurantLive(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void load(), 400);
  }, opts.kinds);

  return { data, setData, error, loading, reload: load };
}

/** Restaurant settings (currency, tax…), cached by the page that asks. */
export function useSettings(): Settings | null {
  return useRestaurantData<Settings>('/settings', { kinds: ['settings'], pollMs: 600_000 }).data;
}

export const money = (n: number | string | null | undefined, currency = 'INR') => formatMoney(n, currency);

const STATUS_STYLE: Record<OrderStatus, string> = {
  placed: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  accepted: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  preparing: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  ready: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  served: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
  completed: 'bg-muted text-muted-foreground',
  cancelled: 'bg-red-500/10 text-red-600 dark:text-red-400',
};

export function OrderStatusBadge({ status, className }: { status: string; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold', STATUS_STYLE[status as OrderStatus] ?? 'bg-muted', className)}>{ORDER_STATUS_LABEL[status as OrderStatus] ?? status}</span>;
}

const PAY_STYLE: Record<string, string> = {
  paid: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  partial: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  unpaid: 'bg-red-500/10 text-red-600 dark:text-red-400',
  refunded: 'bg-muted text-muted-foreground',
};
export function PaymentBadge({ status }: { status: string }) {
  return <span className={cn('inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold capitalize', PAY_STYLE[status] ?? 'bg-muted')}>{status}</span>;
}

/** The green/red square used on Indian menus. */
export function DietMark({ diet, className }: { diet: string | null | undefined; className?: string }) {
  if (!diet) return null;
  const color = diet === 'nonveg' ? 'border-red-600 text-red-600' : diet === 'egg' ? 'border-amber-500 text-amber-500' : 'border-emerald-600 text-emerald-600';
  return (
    <span title={DIET_LABEL[diet as DietType] ?? diet} className={cn('inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px]', color, className)}>
      <span className="size-1.5 rounded-full bg-current" />
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-border/70 bg-card p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({ label, value, sub, icon: Icon, tone }: { label: string; value: string; sub?: string; icon: React.ElementType; tone?: 'warn' | 'good' }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card px-3 py-2.5">
      <div className="flex items-center justify-between">
        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-md', tone === 'warn' ? 'bg-amber-500/10 text-amber-600' : tone === 'good' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-primary/10 text-primary')}><Icon className="size-3.5" /></span>
      </div>
      <p className="mt-1 text-xl font-bold leading-tight tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function LoadState({ loading, error, onRetry, children }: { loading: boolean; error: string | null; onRetry: () => void; children: React.ReactNode }) {
  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
        <p className="text-sm">{error}</p>
        <Button size="sm" variant="outline" className="mt-3" onClick={onRetry}>Retry</Button>
      </div>
    );
  }
  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="size-5 animate-spin" /></div>;
  }
  return <>{children}</>;
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: React.ElementType; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** "3m", "2h" since an ISO time; refreshes with the page's own reloads. */
export function since(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 86400)}d`;
}

export const minutesSince = (iso: string | Date) => Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
