"use client";

import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Filter,
  Globe,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** 1. Bulk Campaigns — Interactive launch/pause simulation with live delivery progress bar */
export function BulkCampaignMockup() {
  const [status, setStatus] = useState<"ready" | "running" | "paused" | "done">("running");
  const [progress, setProgress] = useState(74);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const totalContacts = 4800;

  useEffect(() => {
    if (status !== "running") {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setStatus("done");
          return 100;
        }
        return prev + 2;
      });
    }, 180);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status]);

  const sentCount = Math.round((progress / 100) * totalContacts);
  const deliveredCount = Math.round(sentCount * 0.984);
  const readCount = Math.round(deliveredCount * 0.68);

  const toggleRun = () => {
    if (status === "running") setStatus("paused");
    else if (status === "done") {
      setProgress(12);
      setStatus("running");
    } else {
      setStatus("running");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold text-[var(--m-text-heading)]">
              2026 Monsoon Collection Drop
            </span>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                status === "running"
                  ? "bg-emerald-500/15 text-emerald-700"
                  : status === "done"
                  ? "bg-teal-500/15 text-teal-700"
                  : "bg-amber-500/15 text-amber-800"
              )}
            >
              {status === "running"
                ? "Broadcasting"
                : status === "done"
                ? "Completed"
                : status === "paused"
                ? "Paused"
                : "Ready"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Segment: Opted-in Repeat Buyers · {totalContacts.toLocaleString()} contacts
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleRun}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-[#ffffff] shadow-xs hover:bg-emerald-800 transition-colors"
          >
            {status === "running" ? (
              <>
                <Pause className="size-3.5" />
                Pause
              </>
            ) : status === "done" ? (
              <>
                <RotateCcw className="size-3.5" />
                Replay
              </>
            ) : (
              <>
                <Play className="size-3.5 fill-current" />
                Resume
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setProgress(0);
              setStatus("ready");
            }}
            aria-label="Reset campaign simulation"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)] hover:text-emerald-700"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-[var(--m-text-secondary)]">Batch Queue Progress</span>
          <span className="text-emerald-700 tabular-nums">{progress}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--m-bg-tertiary)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#00C975] to-teal-500 transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-3 pt-2">
          {[
            { label: "Sent", value: sentCount.toLocaleString(), tone: "text-[var(--m-text-heading)]" },
            { label: "Delivered (98.4%)", value: deliveredCount.toLocaleString(), tone: "text-emerald-700" },
            { label: "Read Live", value: readCount.toLocaleString(), tone: "text-teal-700" },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-2.5 text-center"
            >
              <p className={cn("text-base font-extrabold tabular-nums", m.tone)}>{m.value}</p>
              <p className="text-[10px] font-semibold text-slate-600">{m.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** 2. Contact Management & CSV Import — Searchable contact list with opt-in status & tag pills */
const CONTACTS = [
  { name: "Priya Sharma", phone: "+91 98765 43210", tag: "VIP", city: "Mumbai", status: "Opted In" },
  { name: "Arjun Mehta", phone: "+91 87654 32109", tag: "Lead", city: "Bengaluru", status: "Opted In" },
  { name: "Neha Gupta", phone: "+91 76543 21098", tag: "Repeat", city: "Delhi NCR", status: "Opted In" },
  { name: "Rohan Verma", phone: "+91 91234 56780", tag: "VIP", city: "Pune", status: "Opted In" },
];

export function ContactManagementMockup() {
  const [query, setQuery] = useState("");
  const [importedBatch, setImportedBatch] = useState(false);

  const list = importedBatch
    ? [
        ...CONTACTS,
        { name: "Ananya Iyer", phone: "+91 99881 22334", tag: "New CSV", city: "Chennai", status: "Opted In" },
      ]
    : CONTACTS;

  const filtered = list.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.tag.toLowerCase().includes(query.toLowerCase()) ||
      c.city.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-600" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, tag, or city..."
            aria-label="Search contacts"
            className="w-full rounded-xl border border-[var(--m-input-border)] bg-[var(--m-input-bg)] pl-8 pr-3 py-2 text-xs text-[var(--m-text-primary)] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
          />
        </div>
        <button
          type="button"
          onClick={() => setImportedBatch((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-500/20 transition-colors"
        >
          <Upload className="size-3.5" />
          {importedBatch ? "CSV Imported (+1)" : "Simulate CSV Import"}
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)]">
        <div className="grid grid-cols-4 gap-2 border-b border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-600">
          <span>Contact</span>
          <span>Phone</span>
          <span>Tag / City</span>
          <span className="text-right">Consent</span>
        </div>
        {filtered.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-slate-600">
            No contacts match &ldquo;{query}&rdquo;.
          </p>
        ) : (
          filtered.map((c) => (
            <div
              key={c.phone}
              className="grid grid-cols-4 items-center gap-2 border-b border-[var(--m-border-primary)]/60 px-3.5 py-2.5 last:border-0"
            >
              <span className="text-xs font-bold text-[var(--m-text-heading)] truncate">
                {c.name}
              </span>
              <span className="text-[11px] text-slate-600 truncate tabular-nums">
                {c.phone}
              </span>
              <div className="flex items-center gap-1 truncate">
                <span className="rounded-full bg-emerald-500/10 border border-emerald-600/25 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  {c.tag}
                </span>
                <span className="hidden sm:inline text-[10px] text-slate-600">
                  {c.city}
                </span>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="size-3" />
                  {c.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/** 3. Pre-Approved Message Templates — Category tabs + Meta Approved badge + editable variables */
type TemplateCategory = "Marketing" | "Utility" | "Authentication";

const TEMPLATE_BY_CAT: Record<
  TemplateCategory,
  {
    name: string;
    header: string;
    var1Label: string;
    var1Default: string;
    var2Label: string;
    var2Default: string;
    renderBody: (v1: string, v2: string) => string;
  }
> = {
  Marketing: {
    name: "vip_seasonal_offer",
    header: "Early Access Unlocked",
    var1Label: "{{first_name}}",
    var1Default: "Priya",
    var2Label: "{{offer_code}}",
    var2Default: "SAVE25",
    renderBody: (v1, v2) =>
      `Hi ${v1}, unlock 25% off our new arrivals for the next 24 hours using code ${v2} at checkout.`,
  },
  Utility: {
    name: "shipment_dispatched_alert",
    header: "Order Dispatched",
    var1Label: "{{first_name}}",
    var1Default: "Arjun",
    var2Label: "{{order_id}}",
    var2Default: "#CNG-8921",
    renderBody: (v1, v2) =>
      `Hi ${v1}, your order ${v2} has shipped via Express Courier. Tap below for live tracking updates.`,
  },
  Authentication: {
    name: "login_otp_verification",
    header: "One-Time Passcode",
    var1Label: "{{first_name}}",
    var1Default: "Sneha",
    var2Label: "{{otp_code}}",
    var2Default: "482910",
    renderBody: (v1, v2) =>
      `Hi ${v1}, your verification code is ${v2}. This code expires in 10 minutes. Do not share it.`,
  },
};

export function MessageTemplateMockup() {
  const [category, setCategory] = useState<TemplateCategory>("Marketing");
  const current = TEMPLATE_BY_CAT[category];
  const [var1, setVar1] = useState(current.var1Default);
  const [var2, setVar2] = useState(current.var2Default);

  const handleCatChange = (cat: TemplateCategory) => {
    setCategory(cat);
    setVar1(TEMPLATE_BY_CAT[cat].var1Default);
    setVar2(TEMPLATE_BY_CAT[cat].var2Default);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Template category"
          className="inline-flex rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-1"
        >
          {(["Marketing", "Utility", "Authentication"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              onClick={() => handleCatChange(cat)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-bold transition-all",
                category === cat
                  ? "bg-emerald-700 text-[#ffffff] hover:bg-emerald-800"
                  : "text-[var(--m-text-secondary)] hover:text-[var(--m-text-heading)]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-600/30 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">
          <ShieldCheck className="size-3.5" />
          Meta Approved
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
            {current.var1Label}
          </span>
          <input
            type="text"
            value={var1}
            onChange={(e) => setVar1(e.target.value)}
            className="w-full rounded-lg border border-[var(--m-input-border)] bg-[var(--m-input-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--m-text-heading)] focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
            {current.var2Label}
          </span>
          <input
            type="text"
            value={var2}
            onChange={(e) => setVar2(e.target.value)}
            className="w-full rounded-lg border border-[var(--m-input-border)] bg-[var(--m-input-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--m-text-heading)] focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
          />
        </label>
      </div>

      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[#EFEAE2] p-3.5">
        <div className="rounded-xl rounded-tl-none bg-[#ffffff] p-3 shadow-xs">
          <div className="flex items-center justify-between text-[10px] text-slate-600 mb-1">
            <span className="font-mono font-semibold">{current.name}</span>
            <span>{category}</span>
          </div>
          <p className="text-xs font-extrabold text-[#0f172a]">{current.header}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#334155]">
            {current.renderBody(var1 || current.var1Default, var2 || current.var2Default)}
          </p>
        </div>
      </div>
    </div>
  );
}

/** 4. Audience Segmentation — Clickable filter chips dynamically recalculating recipient count */
const SEGMENT_CHIPS = [
  { id: "vip", label: "Tag: VIP", factor: 0.42 },
  { id: "mumbai", label: "City: Mumbai", factor: 0.58 },
  { id: "opted_in", label: "Status: Opted In", factor: 0.96 },
  { id: "active_7d", label: "Active < 7d", factor: 0.64 },
] as const;

export function AudienceSegmentationMockup() {
  const [selected, setSelected] = useState<string[]>(["vip", "opted_in"]);

  const toggleChip = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const baseAudience = 8400;
  const computedCount =
    selected.length === 0
      ? baseAudience
      : Math.max(
          185,
          Math.round(
            selected.reduce((acc, id) => {
              const chip = SEGMENT_CHIPS.find((c) => c.id === id);
              return acc * (chip ? chip.factor : 1);
            }, baseAudience)
          )
        );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--m-text-heading)]">
            <Filter className="size-3.5 text-emerald-700" />
            Click filters to refine target audience
          </span>
          <span className="text-[11px] font-semibold text-slate-600">
            {selected.length} active
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SEGMENT_CHIPS.map((chip) => {
            const active = selected.includes(chip.id);
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleChip(chip.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-bold transition-all",
                  active
                    ? "border-emerald-700 bg-emerald-700 text-[#ffffff] shadow-xs hover:bg-emerald-800"
                    : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)] hover:border-emerald-600/40"
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-600/25 bg-emerald-500/8 p-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/15 text-emerald-700">
            <Users className="size-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[var(--m-text-heading)]">
              Matching Broadcast Recipients
            </p>
            <p className="text-[11px] text-slate-600">
              {selected.length === 0
                ? "All opted-in workspace contacts selected"
                : "Auto-deduplicated & opt-out filtered"}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-extrabold text-emerald-700 tabular-nums">
            {computedCount.toLocaleString()}
          </p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
            Contacts
          </p>
        </div>
      </div>
    </div>
  );
}

/** 5. Message Personalization — Customer profile selector updating WhatsApp bubble live */
const PROFILES = [
  {
    name: "Priya",
    fullName: "Priya Nair",
    city: "Mumbai",
    item: "HydraGlow Serum",
    slot: "Tomorrow, 11:00 AM",
    code: "PRIYA20",
  },
  {
    name: "Arjun",
    fullName: "Arjun Kapoor",
    city: "Bengaluru",
    item: "Pro Fitness Watch",
    slot: "Friday, 4:30 PM",
    code: "ARJUN20",
  },
  {
    name: "Sneha",
    fullName: "Sneha Kulkarni",
    city: "Pune",
    item: "Wellness Checkup",
    slot: "Saturday, 9:30 AM",
    code: "SNEHA20",
  },
] as const;

export function PersonalizedMessageMockup() {
  const [activeIdx, setActiveIdx] = useState(0);
  const profile = PROFILES[activeIdx];

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-600 mr-1">
          Preview as:
        </span>
        {PROFILES.map((p, idx) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={activeIdx === idx}
            onClick={() => setActiveIdx(idx)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-bold transition-all",
              activeIdx === idx
                ? "border-emerald-700 bg-emerald-700 text-[#ffffff] hover:bg-emerald-800"
                : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] text-[var(--m-text-secondary)] hover:border-emerald-600/40"
            )}
          >
            {p.fullName} ({p.city})
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--m-border-primary)]">
        <div className="flex items-center justify-between bg-[#075E54] px-3.5 py-2">
          <span className="text-xs font-bold text-[#ffffff]">WhatsApp Preview · {profile.name}</span>
          <span className="text-[10px] text-[#d1fae5]">Dynamic Variables Active</span>
        </div>
        <div className="bg-[#EFEAE2] p-4">
          <div className="rounded-xl rounded-tl-none bg-[#ffffff] p-3.5 shadow-xs max-w-md">
            <p className="text-xs leading-relaxed text-[#1e293b]">
              Hi{" "}
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-bold text-emerald-700">
                {profile.name}
              </span>
              , your{" "}
              <span className="rounded bg-teal-500/15 px-1.5 py-0.5 font-bold text-teal-700">
                {profile.item}
              </span>{" "}
              slot in{" "}
              <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-bold text-sky-700">
                {profile.city}
              </span>{" "}
              is reserved for{" "}
              <span className="font-bold text-[#0f172a]">{profile.slot}</span>. Use{" "}
              <span className="font-mono font-bold text-emerald-700">{profile.code}</span> for 20%
              off!
            </p>
            <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-slate-600">
              <span>10:15 AM</span>
              <CheckCheck className="size-3 text-[#0284c7]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 6. Carousel Cards & Interactive Buttons — Horizontally navigable 3-card product carousel */
const CAROUSEL_CARDS = [
  {
    title: "Ceramic Pour-Over Kit",
    price: "$48.00",
    tag: "Bestseller",
    accent: "from-emerald-700 to-teal-700",
    cta: "Order Pour-Over",
  },
  {
    title: "Single-Origin Roast Box",
    price: "$32.00",
    tag: "20% Off Today",
    accent: "from-amber-700 to-orange-700",
    cta: "Claim 20% Off",
  },
  {
    title: "Insulated Travel Tumbler",
    price: "$29.00",
    tag: "New Arrival",
    accent: "from-sky-700 to-indigo-700",
    cta: "View Tumbler",
  },
] as const;

export function InteractiveMessageMockup() {
  const [cardIdx, setCardIdx] = useState(0);
  const [tapFeedback, setTapFeedback] = useState<string | null>(null);
  const card = CAROUSEL_CARDS[cardIdx];

  const handleTap = (action: string) => {
    setTapFeedback(`Triggered: "${action}" — tracked in ChatNexGen Analytics`);
  };

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-[var(--m-border-primary)]">
        <div className="flex items-center justify-between bg-[#075E54] px-3.5 py-2">
          <span className="text-xs font-bold text-[#ffffff]">
            WhatsApp Rich Carousel ({cardIdx + 1}/3)
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous carousel card"
              onClick={() => setCardIdx((i) => (i === 0 ? CAROUSEL_CARDS.length - 1 : i - 1))}
              className="grid size-6 place-items-center rounded-md bg-white/15 text-[#ffffff] hover:bg-white/25"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Next carousel card"
              onClick={() => setCardIdx((i) => (i + 1) % CAROUSEL_CARDS.length)}
              className="grid size-6 place-items-center rounded-md bg-white/15 text-[#ffffff] hover:bg-white/25"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-[#EFEAE2] p-3.5 space-y-2.5">
          <div className="rounded-xl rounded-tl-none bg-[#ffffff] p-3 shadow-xs">
            <p className="text-xs text-[#1e293b]">
              Swipe our 2026 Weekend Edit — tap any card below to order directly on WhatsApp!
            </p>
          </div>

          <div className="rounded-xl bg-[#ffffff] overflow-hidden shadow-sm border border-slate-200 max-w-xs">
            <div className={cn("h-20 bg-gradient-to-r p-3 flex items-end justify-between", card.accent)}>
              <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-bold text-[#ffffff]">
                {card.tag}
              </span>
              <span className="text-sm font-extrabold text-[#ffffff] tabular-nums">{card.price}</span>
            </div>
            <div className="p-3 space-y-2">
              <p className="text-xs font-extrabold text-[#0f172a]">{card.title}</p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleTap(card.cta)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-600/30 bg-emerald-500/10 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20"
                >
                  <ExternalLink className="size-3" />
                  {card.cta}
                </button>
                <button
                  type="button"
                  onClick={() => handleTap("Talk to Agent")}
                  className="rounded-lg border border-slate-300 bg-slate-50 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  Ask a Question
                </button>
              </div>
            </div>
          </div>

          {/* Carousel Dots */}
          <div className="flex items-center gap-1.5 pt-0.5">
            {CAROUSEL_CARDS.map((c, idx) => (
              <button
                key={c.title}
                type="button"
                aria-label={`Show card ${idx + 1}: ${c.title}`}
                onClick={() => setCardIdx(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  cardIdx === idx ? "w-5 bg-[#075E54]" : "w-1.5 bg-slate-500"
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {tapFeedback && (
        <div
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-emerald-600/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700"
        >
          <Sparkles className="size-3.5 shrink-0" />
          {tapFeedback}
        </div>
      )}
    </div>
  );
}

/** 7. Campaign Scheduling — Interactive date, time slot, and timezone selector up to 60 days ahead */
const SCHEDULE_DATES = ["14 Jun 2026", "21 Jun 2026", "02 Jul 2026", "18 Jul 2026"] as const;
const TIME_SLOTS = ["09:30 AM", "12:00 PM", "04:00 PM", "07:30 PM"] as const;
const TIMEZONES = ["IST (UTC+5:30)", "GST (UTC+4)", "EST (UTC-5)", "UTC"] as const;

export function SchedulingMockup() {
  const [date, setDate] = useState<string>(SCHEDULE_DATES[0]);
  const [time, setTime] = useState<string>(TIME_SLOTS[0]);
  const [tz, setTz] = useState<string>(TIMEZONES[0]);
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="space-y-3.5">
      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-3.5">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
            <Calendar className="size-3.5 text-emerald-700" />
            1. Select Date (Up to 60 Days Ahead)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {SCHEDULE_DATES.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={date === d}
                onClick={() => {
                  setDate(d);
                  setConfirmed(false);
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-[11px] font-bold transition-all",
                  date === d
                    ? "border-emerald-700 bg-emerald-700 text-[#ffffff] hover:bg-emerald-800"
                    : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)]"
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
              <Clock className="size-3.5 text-emerald-700" />
              2. Time Slot
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {TIME_SLOTS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={time === t}
                  onClick={() => {
                    setTime(t);
                    setConfirmed(false);
                  }}
                  className={cn(
                    "rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-all",
                    time === t
                      ? "border-emerald-600 bg-emerald-500/15 text-emerald-800"
                      : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)]"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
              <Globe className="size-3.5 text-emerald-700" />
              3. Timezone
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {TIMEZONES.map((zone) => (
                <button
                  key={zone}
                  type="button"
                  aria-pressed={tz === zone}
                  onClick={() => {
                    setTz(zone);
                    setConfirmed(false);
                  }}
                  className={cn(
                    "rounded-lg border px-2 py-1.5 text-[10px] font-bold transition-all truncate",
                    tz === zone
                      ? "border-emerald-600 bg-emerald-500/15 text-emerald-800"
                      : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)]"
                  )}
                >
                  {zone}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-600/25 bg-emerald-500/8 p-3.5">
        <div>
          <p className="text-xs font-extrabold text-[var(--m-text-heading)]">
            {confirmed ? "Broadcast Scheduled" : "Scheduled Window"}
          </p>
          <p className="text-[11px] text-[var(--m-text-secondary)]">
            {date} at {time} · {tz} (4,200 recipients)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmed(true)}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-[#ffffff] hover:bg-emerald-800 transition-colors"
        >
          {confirmed ? "Scheduled ✓" : "Confirm Schedule"}
        </button>
      </div>
    </div>
  );
}

/** 8. Real-Time Analytics & Smart Retargeting — Interactive funnel + 1-click retarget preview */
export function AnalyticsMockup() {
  const [retargetMode, setRetargetMode] = useState<"unread" | "clicked" | null>(null);

  const funnel = [
    { label: "Sent", value: "5,400", pct: "100%", bar: 100, color: "bg-slate-400" },
    { label: "Delivered", value: "5,314", pct: "98.4%", bar: 98, color: "bg-emerald-500" },
    { label: "Read", value: "3,720", pct: "68.9%", bar: 69, color: "bg-teal-500" },
    { label: "Clicked", value: "1,642", pct: "30.4%", bar: 30, color: "bg-sky-500" },
    { label: "Replied", value: "894", pct: "16.5%", bar: 17, color: "bg-amber-500" },
  ];

  return (
    <div className="space-y-3.5">
      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-2.5">
        <div className="flex items-center justify-between mb-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--m-text-heading)]">
            <BarChart3 className="size-4 text-emerald-700" />
            Live Conversion Funnel
          </span>
          <span className="text-[11px] font-semibold text-emerald-700">Updated real-time</span>
        </div>
        {funnel.map((row) => (
          <div key={row.label} className="grid grid-cols-[72px_1fr_86px] items-center gap-3">
            <span className="text-xs font-bold text-[var(--m-text-secondary)]">{row.label}</span>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--m-bg-tertiary)]">
              <div className={cn("h-full rounded-full", row.color)} style={{ width: `${row.bar}%` }} />
            </div>
            <span className="text-right text-xs font-extrabold text-[var(--m-text-heading)] tabular-nums">
              {row.value}{" "}
              <span className="text-[10px] font-semibold text-slate-600">
                ({row.pct})
              </span>
            </span>
          </div>
        ))}
      </div>

      {/* 1-Click Smart Retargeting */}
      <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/8 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--m-text-heading)]">
            <Repeat className="size-3.5 text-emerald-700" />
            Smart Retargeting Actions
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={retargetMode === "unread"}
              onClick={() => setRetargetMode("unread")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all",
                retargetMode === "unread"
                  ? "bg-emerald-700 text-[#ffffff] hover:bg-emerald-800"
                  : "bg-[var(--m-bg-secondary)] border border-[var(--m-border-primary)] text-[var(--m-text-heading)] hover:border-emerald-600/50"
              )}
            >
              1-Click Retarget Unread (1,594)
            </button>
            <button
              type="button"
              aria-pressed={retargetMode === "clicked"}
              onClick={() => setRetargetMode("clicked")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all",
                retargetMode === "clicked"
                  ? "bg-emerald-700 text-[#ffffff] hover:bg-emerald-800"
                  : "bg-[var(--m-bg-secondary)] border border-[var(--m-border-primary)] text-[var(--m-text-heading)] hover:border-emerald-600/50"
              )}
            >
              Retarget Clicked (1,642)
            </button>
          </div>
        </div>

        {retargetMode && (
          <div
            aria-live="polite"
            className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-3 py-2 text-xs text-[var(--m-text-secondary)]"
          >
            {retargetMode === "unread" ? (
              <span>
                <strong>Draft Ready:</strong> Follow-up reminder queued for{" "}
                <strong className="text-emerald-700">1,594 contacts</strong>{" "}
                who delivered but haven&apos;t opened after 24 hours.
              </span>
            ) : (
              <span>
                <strong>Draft Ready:</strong> Limited-time checkout nudge queued for{" "}
                <strong className="text-emerald-700">1,642 high-intent link clickers</strong>.
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
