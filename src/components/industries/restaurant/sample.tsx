"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { DietType } from "@/lib/restaurant/constants";

/**
 * Sample restaurant data for the hotels and restaurants page demos. Statuses,
 * labels, bill maths and WhatsApp texts come from the real restaurant module
 * (src/lib/restaurant), so the demos behave like the product. Nothing here is
 * sent anywhere.
 */

export const RESTAURANT = "Coral Bay Kitchen";
export const GST_PERCENT = 5;
export const SERVICE_PERCENT = 5;

export interface SampleItem {
  id: string;
  name: string;
  category: string;
  price: number;
  diet: DietType;
  description: string;
  featured?: boolean;
  soldOut?: boolean;
}

export const MENU: SampleItem[] = [
  { id: "pt", name: "Paneer Tikka", category: "Starters", price: 280, diet: "veg", description: "Chargrilled cottage cheese, mint chutney", featured: true },
  { id: "c65", name: "Chicken 65", category: "Starters", price: 320, diet: "nonveg", description: "Spicy fried chicken, curry leaves" },
  { id: "hbk", name: "Hara Bhara Kabab", category: "Starters", price: 220, diet: "vegan", description: "Spinach and green pea patties" },
  { id: "dm", name: "Dal Makhani", category: "Mains", price: 260, diet: "veg", description: "Slow-cooked black lentils, butter", featured: true },
  { id: "bc", name: "Butter Chicken", category: "Mains", price: 380, diet: "nonveg", description: "Tandoori chicken in tomato gravy" },
  { id: "ec", name: "Egg Curry", category: "Mains", price: 220, diet: "egg", description: "Boiled eggs in onion tomato masala" },
  { id: "vb", name: "Veg Biryani", category: "Mains", price: 240, diet: "veg", description: "Basmati rice, vegetables, raita" },
  { id: "bn", name: "Butter Naan", category: "Breads", price: 60, diet: "veg", description: "Tandoor-baked, brushed with butter" },
  { id: "lassi", name: "Sweet Lassi", category: "Drinks", price: 90, diet: "veg", description: "Chilled sweet yoghurt drink" },
  { id: "cc", name: "Cold Coffee", category: "Drinks", price: 120, diet: "veg", description: "Blended with ice cream", soldOut: true },
];

export const CATEGORIES = [...new Set(MENU.map((i) => i.category))];
export const itemById = (id: string) => MENU.find((i) => i.id === id)!;

const DIET_COLOUR: Record<DietType, string> = {
  veg: "border-[#15803d] text-[#15803d]",
  vegan: "border-[#15803d] text-[#15803d]",
  nonveg: "border-[#b91c1c] text-[#b91c1c]",
  egg: "border-[#d97706] text-[#d97706]",
};

/** The square veg / non-veg mark printed on Indian menus. */
export function DietMark({ diet }: { diet: DietType }) {
  return (
    <span className={cn("inline-grid size-3.5 shrink-0 place-items-center rounded-[3px] border-[1.5px]", DIET_COLOUR[diet])} aria-label={diet === "nonveg" ? "Non-veg" : diet === "egg" ? "Contains egg" : diet === "vegan" ? "Vegan" : "Veg"}>
      <span className="size-1.5 rounded-full bg-current" />
    </span>
  );
}

/** A phone outline around the guest's table page. */
export function GuestPhone({ title, subtitle, children, className }: { title: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[320px] overflow-hidden rounded-[1.75rem] border-[6px] border-[#1f2937] bg-[#ffffff] shadow-[0_18px_40px_-18px_rgba(15,23,42,0.5)]", className)}>
      <div className="bg-[#064e3b] px-4 pb-3 pt-4">
        <p className="text-[13px] font-bold text-[#ffffff]">{title}</p>
        {subtitle && <p className="text-[11px] text-[#a7f3d0]">{subtitle}</p>}
      </div>
      <div className="flex h-[400px] flex-col">{children}</div>
    </div>
  );
}

export function StatusBadge({ tone, children }: { tone: "new" | "work" | "ready" | "done" | "muted" | "warn"; children: ReactNode }) {
  const styles = {
    new: "bg-amber-100 text-amber-800",
    work: "bg-sky-100 text-sky-800",
    ready: "bg-emerald-100 text-emerald-800",
    done: "bg-slate-100 text-slate-600",
    muted: "bg-slate-100 text-slate-500",
    warn: "bg-rose-100 text-rose-700",
  } as const;
  return <span className={cn("inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold", styles[tone])}>{children}</span>;
}
