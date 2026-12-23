"use client";

import { useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import { BarChart3, ChefHat, CreditCard, HandPlatter, MessageSquareHeart, ScanLine, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const loading = () => <div className="min-h-[520px] animate-pulse rounded-2xl border border-slate-200 bg-slate-50 motion-reduce:animate-none" aria-hidden />;

/**
 * The restaurant module's main screens, one demo at a time. Each demo is its
 * own chunk, so the page downloads only the one being shown.
 */
const TABS: { key: string; name: string; icon: LucideIcon; hint: string; Demo: ComponentType }[] = [
  {
    key: "ordering",
    name: "QR table ordering",
    icon: ScanLine,
    hint: "Order like a guest: add dishes, open the cart and place the order. Watch it arrive on your screen.",
    Demo: dynamic(() => import("./demos/qr-ordering-demo"), { loading }),
  },
  {
    key: "kitchen",
    name: "Kitchen display",
    icon: ChefHat,
    hint: "Move orders from new to cooking to ready. The guest gets a WhatsApp update at each step.",
    Demo: dynamic(() => import("./demos/kitchen-demo"), { loading }),
  },
  {
    key: "service",
    name: "Tables and requests",
    icon: HandPlatter,
    hint: "Call a waiter or ask for the bill from the table, then handle the request as staff.",
    Demo: dynamic(() => import("./demos/table-service-demo"), { loading }),
  },
  {
    key: "billing",
    name: "Bills and payments",
    icon: CreditCard,
    hint: "Turn service charge on or off, add a discount, then split the bill between cash and UPI.",
    Demo: dynamic(() => import("./demos/billing-demo"), { loading }),
  },
  {
    key: "feedback",
    name: "Feedback and reviews",
    icon: MessageSquareHeart,
    hint: "Rate the meal as a guest. Try 5 stars, then start over and try 2.",
    Demo: dynamic(() => import("./demos/feedback-demo"), { loading }),
  },
  {
    key: "sales",
    name: "Sales and analytics",
    icon: BarChart3,
    hint: "Switch the date range to see revenue, best sellers and your busiest hours.",
    Demo: dynamic(() => import("./demos/sales-demo"), { loading }),
  },
];

export function RestaurantExplorer() {
  const [key, setKey] = useState(TABS[0].key);
  const tab = TABS.find((t) => t.key === key)!;
  return (
    <div>
      <div role="group" aria-label="Choose a restaurant feature to try" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={t.key === key}
            onClick={() => setKey(t.key)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600",
              t.key === key ? "border-emerald-600 bg-emerald-600 !text-white" : "border-slate-200 bg-white text-[var(--m-text-secondary)] hover:border-emerald-400"
            )}
          >
            <t.icon className="size-4" aria-hidden /> {t.name}
          </button>
        ))}
      </div>
      <p className="mb-4 mt-5 text-center text-sm text-[var(--m-text-secondary)]">{tab.hint}</p>
      <tab.Demo key={tab.key} />
    </div>
  );
}
