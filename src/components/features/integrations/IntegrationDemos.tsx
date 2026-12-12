"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Download, FileSpreadsheet, Megaphone, MessageCircle, QrCode, Star, Webhook } from "lucide-react";
import { Panel } from "@/components/features/shared-inbox/ui/InboxMockups";
import { cn } from "@/lib/utils";

/** Integration demos for /integrations. Sample data only; nothing is connected or sent. */

/* Hero: the hub */
const NODES = [
  { id: "whatsapp", label: "WhatsApp API", icon: MessageCircle, color: "#25d366", flow: "Every message, reply, template and delivery status goes through Meta's official WhatsApp Cloud API." },
  { id: "ads", label: "Meta ads", icon: Megaphone, color: "#0866ff", flow: "People who tap a Click-to-WhatsApp ad arrive as leads, with the ad they came from." },
  { id: "sheets", label: "Google Sheets", icon: FileSpreadsheet, color: "#0f9d58", flow: "New leads and bookings are added to your Google Sheet as they happen." },
  { id: "webhooks", label: "Webhooks", icon: Webhook, color: "#7c3aed", flow: "Automations can send data to your own systems, or to tools such as Zapier or Make." },
  { id: "reviews", label: "Google reviews", icon: Star, color: "#f59e0b", flow: "Review QR codes and links send happy customers to your Google review page." },
  { id: "files", label: "CSV and Excel", icon: Download, color: "#0ea5e9", flow: "Import contacts from sheets, documents and photos, and export them as CSV." },
] as const;

export function HeroHub() {
  const [active, setActive] = useState<(typeof NODES)[number]["id"]>("whatsapp");
  const node = NODES.find((n) => n.id === active)!;
  return (
    <div className="p-4 sm:p-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {NODES.map((n) => (
          <button
            key={n.id}
            type="button"
            aria-pressed={active === n.id}
            onClick={() => setActive(n.id)}
            className={cn("flex items-center gap-2 rounded-xl border p-2.5 text-left text-[12px] font-bold transition-all", active === n.id ? "border-emerald-500 bg-emerald-500/5 shadow-[0_8px_24px_rgba(0,201,117,0.12)]" : "border-[var(--m-border-primary)] hover:border-emerald-500/40")}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg text-[#ffffff]" style={{ background: n.color }}><n.icon className="size-4" aria-hidden /></span>
            <span className="text-[var(--m-text-heading)]">{n.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-start gap-3 rounded-xl bg-[var(--m-bg-secondary)] p-3.5" aria-live="polite">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#00C975] text-[11px] font-extrabold text-[#ffffff]" aria-hidden>CNG</span>
        <p className="text-[12px] leading-relaxed text-[var(--m-text-secondary)]"><span className="font-bold text-[var(--m-text-heading)]">{node.label} ⇄ ChatNexGen.</span> {node.flow}</p>
      </div>
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--m-text-tertiary)]">{label}</p>
      <p className={cn("mt-0.5 truncate rounded-md border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-2.5 py-1.5 text-[12px] text-[var(--m-text-heading)]", mono && "font-mono")}>{value}</p>
    </div>
  );
}

/* 01 WhatsApp Business API */
export function WhatsAppApiDemo() {
  const [step, setStep] = useState(0);
  const checks = ["Access token accepted", "Phone number found: Sunrise Clinic", "Messages will arrive in your inbox", "Your approved templates can be synced from Meta"];
  return (
    <Panel caption={step === 0 ? "Paste the IDs from Meta once. The setup guide shows where to find each one." : step < checks.length ? "Checking the connection…" : "Connected. Customers can now message you, and your team can reply."}>
      <div className="grid gap-2.5 p-4 sm:grid-cols-2">
        <Field label="Phone Number ID" value="109876543210987" mono />
        <Field label="WhatsApp Business Account ID" value="210987654321098" mono />
        <div className="sm:col-span-2"><Field label="Permanent access token" value="EAAG••••••••••••••••••••••••••" mono /></div>
      </div>
      <div className="border-t border-[var(--m-border-primary)] p-4">
        <ul className="space-y-1.5">
          {checks.map((c, i) => (
            <li key={c} className={cn("flex items-center gap-2 text-[12px] transition-opacity", step > i ? "font-semibold text-emerald-700" : "text-[var(--m-text-tertiary)] opacity-60")}>
              {step > i ? <CheckCircle2 className="size-4" aria-hidden /> : <Circle className="size-4" aria-hidden />} {c}
            </li>
          ))}
        </ul>
        <button
          type="button"
          disabled={step > 0 && step < checks.length}
          onClick={() => {
            setStep(0);
            checks.forEach((_, i) => setTimeout(() => setStep(i + 1), 450 * (i + 1)));
          }}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-[#ffffff] disabled:opacity-60"
        >
          {step >= checks.length ? "Test again" : "Save and test connection"}
        </button>
      </div>
    </Panel>
  );
}

/* 03 Google Sheets */
type Row = { type: string; name: string; detail: string };

export function SheetsDemo() {
  const [connected, setConnected] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const add = (r: Row) => setRows((x) => [...x, r]);
  return (
    <Panel caption={!connected ? "Paste the web app link from the ready-made Google Apps Script." : rows.length ? "Each event becomes a new row in your sheet within seconds." : "Connected. Try an event below."}>
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--m-border-primary)] p-3">
        <span className="min-w-0 flex-1 truncate rounded-md border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--m-text-secondary)]">https://script.google.com/macros/s/AKfy…/exec</span>
        <button type="button" onClick={() => setConnected(true)} disabled={connected} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-[#ffffff] disabled:opacity-60">
          {connected ? "Connected" : "Connect"}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--m-border-primary)] p-3">
        {[
          { label: "New WhatsApp lead", row: { type: "lead", name: "Rohan Mehta", detail: "First message: Is the 2 BHK still available?" } },
          { label: "New booking", row: { type: "booking", name: "Ananya Rao", detail: "Hair spa · Sat 5:00 PM · Token 4" } },
          { label: "Send a test row", row: { type: "test", name: "ChatNexGen", detail: "Test row: your sheet is connected" } },
        ].map((b) => (
          <button key={b.label} type="button" disabled={!connected} onClick={() => add(b.row)} className="rounded-full border border-[var(--m-border-primary)] px-3 py-1 text-[11px] font-bold text-[var(--m-text-secondary)] hover:border-emerald-500/50 disabled:opacity-40">
            + {b.label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-[11px]">
          <thead className="bg-[#e8f5e9] text-[#1b5e20]">
            <tr>{["", "type", "name", "details"].map((h) => <th key={h} className="border border-[#c8e6c9] px-2 py-1 font-bold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {(rows.length ? rows : [{ type: "", name: "", detail: "" }]).map((r, i) => (
              <tr key={i} className="text-[var(--m-text-heading)]">
                <td className="w-6 border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-2 py-1 text-center text-[var(--m-text-tertiary)]">{i + 2}</td>
                <td className="border border-[var(--m-border-primary)] px-2 py-1">{r.type}</td>
                <td className="border border-[var(--m-border-primary)] px-2 py-1">{r.name}</td>
                <td className="border border-[var(--m-border-primary)] px-2 py-1">{r.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* 04 Webhooks */
export function WebhookDemo() {
  const [sent, setSent] = useState(false);
  return (
    <Panel caption={sent ? "Your server answered 200 OK, so the automation carried on. A failed call is shown in the automation's log." : "Add a Send webhook step to any automation. It posts to your URL when the automation runs."}>
      <div className="space-y-2 p-4">
        <ol className="space-y-1.5 text-[12px]">
          {["When: a tag is added · Hot lead", "Then: assign the chat to Amit", "Then: send webhook"].map((s, i) => (
            <li key={s} className="flex items-center gap-2 rounded-lg border border-[var(--m-border-primary)] px-3 py-2 text-[var(--m-text-secondary)]">
              <span className="grid size-5 place-items-center rounded-full bg-emerald-500/10 text-[10px] font-bold text-emerald-700">{i + 1}</span> {s}
            </li>
          ))}
        </ol>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="URL" value="https://api.yourcompany.com/leads" mono />
          <Field label="Header" value="x-api-key: ••••••" mono />
        </div>
      </div>
      <div className="border-t border-[var(--m-border-primary)] p-4">
        <button type="button" onClick={() => setSent(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-[#ffffff]">
          <Webhook className="size-3.5" aria-hidden /> {sent ? "Run again" : "Run the automation"}
        </button>
        {sent && (
          <pre className="mt-3 overflow-x-auto rounded-lg bg-[#0f172a] p-3 text-[11px] leading-relaxed text-[#a7f3d0]">
{`POST https://api.yourcompany.com/leads
content-type: application/json

{
  "stepId": "3f2c…",
  "contactId": "a81d…",
  "conversationId": "c47e…"
}`}
          </pre>
        )}
      </div>
    </Panel>
  );
}

/* 05 Google reviews */
export function ReviewsLinkDemo() {
  const [linked, setLinked] = useState(false);
  return (
    <Panel caption={linked ? "Your review page is ready. Put its QR code on your counter, bills and thank-you messages." : "Add your Google review link once from the Reviews section."}>
      <div className="space-y-3 p-4">
        <Field label="Google review link" value="https://g.page/r/CbX1…/review" mono />
        <button type="button" onClick={() => setLinked(true)} disabled={linked} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-[#ffffff] disabled:opacity-60">
          <Star className="size-3.5" aria-hidden /> {linked ? "Link checked" : "Check and save"}
        </button>
        {linked && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-lg border border-[var(--m-border-primary)] bg-[#ffffff]"><QrCode className="size-8 text-[#0f172a]" aria-hidden /></span>
            <div className="text-[12px]">
              <p className="font-bold text-[var(--m-text-heading)]">Review QR code and page created</p>
              <Link href="/qr-codes" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">See QR codes and standees <ArrowRight className="size-3" aria-hidden /></Link>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}
