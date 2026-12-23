"use client";

import { useState } from "react";
import { Chip, DemoFrame, PanelTitle } from "@/components/features/clinic/demos/kit";
import { formatMoney } from "@/lib/restaurant/pricing";
import { cn } from "@/lib/utils";

/** The same ranges the Sales & Analytics page offers. */
const RANGES = [1, 7, 30, 90] as const;
type Range = (typeof RANGES)[number];
const RANGE_LABEL: Record<Range, string> = { 1: "Today", 7: "7 days", 30: "30 days", 90: "90 days" };

const DATA: Record<Range, { revenue: number; orders: number; rating: number; top: [string, number][] }> = {
  1: { revenue: 38_420, orders: 64, rating: 4.6, top: [["Paneer Tikka", 31], ["Butter Naan", 88], ["Dal Makhani", 24], ["Veg Biryani", 19], ["Sweet Lassi", 27]] },
  7: { revenue: 2_41_800, orders: 412, rating: 4.5, top: [["Butter Naan", 560], ["Paneer Tikka", 198], ["Sweet Lassi", 176], ["Dal Makhani", 151], ["Butter Chicken", 132]] },
  30: { revenue: 10_12_350, orders: 1_718, rating: 4.5, top: [["Butter Naan", 2_310], ["Paneer Tikka", 840], ["Dal Makhani", 702], ["Sweet Lassi", 655], ["Veg Biryani", 590]] },
  90: { revenue: 29_64_900, orders: 5_102, rating: 4.4, top: [["Butter Naan", 6_880], ["Paneer Tikka", 2_460], ["Dal Makhani", 2_115], ["Butter Chicken", 1_930], ["Sweet Lassi", 1_870]] },
};

/** Share of orders by hour, 11am to 11pm: lunch and dinner peaks. */
const HOURS = [
  ["11am", 3], ["12pm", 8], ["1pm", 12], ["2pm", 9], ["3pm", 4], ["4pm", 3], ["5pm", 4],
  ["6pm", 6], ["7pm", 10], ["8pm", 15], ["9pm", 14], ["10pm", 9], ["11pm", 3],
] as const;
const PEAK = Math.max(...HOURS.map(([, v]) => v));

export default function SalesDemo() {
  const [range, setRange] = useState<Range>(30);
  const d = DATA[range];
  const maxTop = Math.max(...d.top.map(([, q]) => q));
  const top = [...d.top].sort((a, b) => b[1] - a[1]);

  return (
    <DemoFrame onReset={() => setRange(30)}>
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[13px] font-semibold text-[var(--m-text-heading)]">Sales &amp; Analytics</h3>
          <div className="flex gap-1.5">
            {RANGES.map((r) => <Chip key={r} active={r === range} onClick={() => setRange(r)}>{RANGE_LABEL[r]}</Chip>)}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-live="polite">
          {[
            ["Revenue", formatMoney(d.revenue)],
            ["Orders", d.orders.toLocaleString("en-IN")],
            ["Average order", formatMoney(Math.round(d.revenue / d.orders))],
            ["Guest rating", `${d.rating} / 5`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-200 p-3.5">
              <dt className="text-[11px] text-[var(--m-text-tertiary)]">{label}</dt>
              <dd key={`${range}-${label}`} className="mt-0.5 text-lg font-bold tabular-nums text-[var(--m-text-heading)] duration-300 animate-in fade-in motion-reduce:animate-none sm:text-xl">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4">
            <PanelTitle aside={<span className="text-[11px] text-[var(--m-text-tertiary)]">By quantity</span>}>Best-selling dishes</PanelTitle>
            <ul className="space-y-2.5">
              {top.map(([name, qty]) => (
                <li key={name}>
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[var(--m-text-primary)]">{name}</span>
                    <span className="tabular-nums text-[var(--m-text-tertiary)]">{qty.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${(qty / maxTop) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <PanelTitle aside={<span className="text-[11px] text-[var(--m-text-tertiary)]">Plan staff around the peaks</span>}>Busiest hours</PanelTitle>
            <div className="flex h-40 items-end gap-1" role="img" aria-label="Orders by hour: busiest at 1pm and 8pm">
              {HOURS.map(([h, v]) => (
                <div key={h} className="flex flex-1 flex-col items-center gap-1">
                  <div className={cn("w-full rounded-t", v === PEAK ? "bg-emerald-600" : "bg-emerald-200")} style={{ height: `${(v / PEAK) * 128}px` }} />
                  <span className="text-[9px] text-[var(--m-text-tertiary)]">{h.replace("m", "")}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
