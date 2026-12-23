"use client";

import { useState } from "react";
import { BellRing, Clock, StickyNote } from "lucide-react";
import { DemoFrame, PanelTitle, WhatsAppChat, type ChatMessage } from "@/components/features/clinic/demos/kit";
import { DEFAULT_NOTIFICATION_TEMPLATES, ORDER_STATUS_LABEL, nextOrderStatus, renderTemplate, type OrderStatus } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";
import { RESTAURANT } from "../sample";

interface Ticket {
  n: number;
  table: string;
  guest: string;
  minutes: number;
  items: string[];
  note?: string;
  status: OrderStatus;
}

const START: Ticket[] = [
  { n: 1042, table: "Table 4", guest: "Meera", minutes: 1, items: ["2 × Paneer Tikka", "1 × Dal Makhani", "3 × Butter Naan"], note: "Less spicy please", status: "placed" },
  { n: 1041, table: "Table 9", guest: "Arjun", minutes: 6, items: ["1 × Veg Biryani", "2 × Sweet Lassi"], status: "accepted" },
  { n: 1040, table: "Takeaway", guest: "Kabir", minutes: 12, items: ["1 × Butter Chicken", "4 × Butter Naan"], status: "preparing" },
  { n: 1039, table: "Table 2", guest: "Sana", minutes: 18, items: ["1 × Egg Curry", "2 × Butter Naan"], status: "ready" },
];

const COLUMNS: { title: string; statuses: OrderStatus[]; accent: string }[] = [
  { title: "New", statuses: ["placed"], accent: "bg-[#f59e0b]" },
  { title: "Cooking", statuses: ["accepted", "preparing"], accent: "bg-[#38bdf8]" },
  { title: "Ready to serve", statuses: ["ready"], accent: "bg-[#34d399]" },
];

const ACTION: Partial<Record<OrderStatus, string>> = { placed: "Accept", accepted: "Start cooking", preparing: "Mark ready", ready: "Served" };
/** Which guest WhatsApp message each move sends (the restaurant's default templates). */
const MESSAGE_ON: Partial<Record<OrderStatus, keyof typeof DEFAULT_NOTIFICATION_TEMPLATES>> = { accepted: "order_accepted", ready: "order_ready" };

const firstMessages = (): ChatMessage[] => [
  { id: "placed", from: "clinic", time: "8:41 pm", text: renderTemplate(DEFAULT_NOTIFICATION_TEMPLATES.order_placed.text, { name: "Meera", order: 1042, restaurant: RESTAURANT, table: "Table 4", total: "₹766", link: "coralbay.in/t/1042" }) },
];

export default function KitchenDemo() {
  const [tickets, setTickets] = useState(START);
  const [messages, setMessages] = useState<ChatMessage[]>(firstMessages);

  const advance = (n: number) => {
    const t = tickets.find((x) => x.n === n);
    const to = t && nextOrderStatus(t.status);
    if (!t || !to) return;
    setTickets((list) => list.map((x) => (x.n === n ? { ...x, status: to } : x)));
    const event = MESSAGE_ON[to];
    // Meera's phone is the one shown; her order's messages land in the chat.
    if (t.n === 1042 && event) {
      const text = renderTemplate(DEFAULT_NOTIFICATION_TEMPLATES[event].text, { name: t.guest, order: t.n, restaurant: RESTAURANT });
      setMessages((m) => [...m, { id: `${to}-${m.length}`, from: "clinic", time: to === "ready" ? "8:57 pm" : "8:43 pm", text }]);
    }
  };
  const reset = () => { setTickets(START); setMessages(firstMessages()); };
  const active = tickets.filter((t) => t.status !== "served" && t.status !== "completed");

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="bg-[#0b1220] p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-[13px] font-semibold text-[#f8fafc]"><BellRing className="size-4 text-[#fbbf24]" aria-hidden /> Kitchen Display</h3>
          <span className="text-[11px] text-[#94a3b8]">{active.length} active orders</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {COLUMNS.map((col) => {
            const list = tickets.filter((t) => col.statuses.includes(t.status));
            return (
              <div key={col.title} className="rounded-xl bg-[#111a2e] p-2.5">
                <p className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#cbd5e1]">
                  <span className={cn("size-2 rounded-full", col.accent)} aria-hidden /> {col.title}
                  <span className="ml-auto tabular-nums text-[#64748b]">{list.length}</span>
                </p>
                <ul className="space-y-2">
                  {list.length === 0 && <li className="rounded-lg border border-dashed border-[#334155] p-3 text-center text-[11px] text-[#64748b]">Nothing here</li>}
                  {list.map((t) => (
                    <li key={t.n} className="rounded-lg border border-[#1e293b] bg-[#16213a] p-2.5 duration-300 animate-in fade-in zoom-in-95 motion-reduce:animate-none">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-[#f8fafc]">#{t.n}</span>
                        <span className={cn("inline-flex items-center gap-1 text-[10px] tabular-nums", t.minutes >= 15 ? "text-[#fca5a5]" : "text-[#94a3b8]")}><Clock className="size-3" aria-hidden />{t.minutes} min</span>
                      </div>
                      <p className="text-[11px] font-medium text-[#a7f3d0]">{t.table}</p>
                      <ul className="mt-1.5 space-y-0.5">
                        {t.items.map((i) => <li key={i} className="text-[11px] leading-snug text-[#e2e8f0]">{i}</li>)}
                      </ul>
                      {t.note && <p className="mt-1.5 flex items-start gap-1 rounded bg-[#422006] px-1.5 py-1 text-[10px] text-[#fde68a]"><StickyNote className="mt-px size-3 shrink-0" aria-hidden />{t.note}</p>}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-[#94a3b8]">{ORDER_STATUS_LABEL[t.status]}</span>
                        <button type="button" onClick={() => advance(t.n)} className="rounded-md bg-[#059669] px-2.5 py-1 text-[11px] font-semibold text-[#ffffff] transition-colors hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-[#34d399]">
                          {ACTION[t.status]}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        {tickets.some((t) => t.status === "served") && (
          <p className="mt-3 text-[11px] text-[#94a3b8]">Served: {tickets.filter((t) => t.status === "served").map((t) => `#${t.n}`).join(", ")}. The table is freed once it has no active orders.</p>
        )}
      </div>
      <div className="bg-slate-50 p-4 sm:p-6">
        <PanelTitle aside={<span className="text-[11px] text-[var(--m-text-tertiary)]">Order #1042</span>}>Meera&apos;s WhatsApp</PanelTitle>
        <WhatsAppChat name={RESTAURANT} messages={messages} className="h-[300px]" />
        <p className="mt-3 text-[11px] leading-relaxed text-[var(--m-text-tertiary)]">Accept and mark #1042 ready on the kitchen screen. Meera gets a WhatsApp message at each step. You can edit every message or switch it off.</p>
      </div>
    </DemoFrame>
  );
}
