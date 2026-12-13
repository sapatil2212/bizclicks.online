"use client";

import { useState } from "react";
import { CreditCard, MessageCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import { RazorpayIntegration } from "@/components/super-admin/integrations/razorpay-card";
import { WhatsappIntegration } from "@/components/super-admin/integrations/whatsapp-card";

const TABS = [
  { id: "razorpay", label: "Razorpay", icon: CreditCard, intro: "Payment gateway for signups and renewals. Keys saved here override the server .env." },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle, intro: "ChatNexGen's official WhatsApp number. Used to send the welcome message to new tenants." },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function IntegrationsPage() {
  const [tab, setTab] = useState<TabId>("razorpay");
  const active = TABS.find((t) => t.id === tab)!;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Integrations</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{active.intro}</p>
        </div>
        <div role="tablist" aria-label="Integrations" className="inline-flex rounded-xl border border-border/70 bg-muted/40 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors", tab === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              <t.icon className="size-3.5" /> {t.label}
            </button>
          ))}
        </div>
      </div>
      {tab === "razorpay" ? <RazorpayIntegration /> : <WhatsappIntegration />}
    </div>
  );
}
