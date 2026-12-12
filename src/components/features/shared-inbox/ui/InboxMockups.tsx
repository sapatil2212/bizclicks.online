"use client";

import { useEffect, useMemo, useState } from "react";
import { Bot, Check, CheckCheck, Clock, FileText, Lock, Plus, Send, Sparkles, Star, StickyNote, Tag, UserRound, Wand2, X, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Small working copies of the real inbox (src/components/inbox/wa) for the
 * Shared Team Inbox page. Sample data only; nothing is sent anywhere.
 * White on dark surfaces is written as #ffffff because the light theme remaps
 * `text-white`.
 */

export const AGENTS = [
  { id: "priya", name: "Priya", you: true, color: "#10b981" },
  { id: "amit", name: "Amit", color: "#0ea5e9" },
  { id: "sana", name: "Sana", color: "#8b5cf6" },
] as const;
export type AgentId = (typeof AGENTS)[number]["id"];

export type Status = "open" | "ai" | "resolved";

export interface Chat {
  id: string;
  name: string;
  last: string;
  time: string;
  unread: number;
  agent: AgentId | null;
  status: Status;
  starred?: boolean;
}

export const CHATS: Chat[] = [
  { id: "rohan", name: "Rohan Mehta", last: "Is the 2 BHK still available?", time: "10:42", unread: 2, agent: null, status: "open" },
  { id: "ananya", name: "Ananya Rao", last: "Can I move my visit to Friday?", time: "10:31", unread: 0, agent: "priya", status: "open" },
  { id: "imran", name: "Imran Khan", last: "Price for a full service?", time: "10:15", unread: 1, agent: "amit", status: "open" },
  { id: "neha", name: "Neha Joshi", last: "What are your Sunday timings?", time: "09:58", unread: 0, agent: null, status: "ai", starred: true },
  { id: "kabir", name: "Kabir Shah", last: "Thanks, got the invoice 👍", time: "Yesterday", unread: 0, agent: "sana", status: "resolved" },
];

export const agentOf = (id: AgentId | null) => AGENTS.find((a) => a.id === id);

export function Avatar({ name, color = "#64748b", size = "md" }: { name: string; color?: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-full font-bold text-[#ffffff]", size === "sm" ? "size-5 text-[9px]" : "size-8 text-[11px]")}
      style={{ background: color }}
    >
      {name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
    </span>
  );
}

/** Frame shared by every mockup: a light panel with an optional caption line. */
export function Panel({ children, caption, className }: { children: React.ReactNode; caption?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)]", className)}>
      {children}
      {caption && <div className="border-t border-[var(--m-border-primary)] bg-emerald-500/5 px-4 py-2.5 text-[11px] font-semibold text-emerald-700" aria-live="polite">{caption}</div>}
    </div>
  );
}

export function Bubble({ from, children, note }: { from: "customer" | "agent"; children: React.ReactNode; note?: string }) {
  return (
    <div className={cn("max-w-[85%] rounded-lg px-3 py-2 text-[12px] leading-snug shadow-xs", from === "customer" ? "mr-auto bg-[#ffffff] text-[#111b21]" : "ml-auto bg-[#d9fdd3] text-[#111b21]")}>
      {children}
      {note && (
        <span className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-[#667781]">
          {note} {from === "agent" && <CheckCheck className="size-3 text-[#53bdeb]" aria-hidden />}
        </span>
      )}
    </div>
  );
}

export function ChatBg({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-2 bg-[#efeae2] p-3", className)}>{children}</div>;
}

/* ── 01 Assign ──────────────────────────────────────────────────────── */

export function AssignMockup() {
  const [owners, setOwners] = useState<Record<string, AgentId | null>>(() => Object.fromEntries(CHATS.slice(0, 3).map((c) => [c.id, c.agent])));
  const [selected, setSelected] = useState("rohan");
  const [last, setLast] = useState<string | null>(null);
  const chat = CHATS.find((c) => c.id === selected)!;

  const assign = (id: AgentId | null) => {
    setOwners((o) => ({ ...o, [selected]: id }));
    const a = agentOf(id);
    setLast(id ? `${chat.name} is assigned to ${a?.name}${a && "you" in a ? " (you)" : ""}. Everyone sees it.` : `${chat.name} is unassigned again.`);
  };

  return (
    <Panel caption={last ?? "Pick a chat, then choose who should handle it."}>
      <ul className="divide-y divide-[var(--m-border-primary)]">
        {CHATS.slice(0, 3).map((c) => {
          const owner = agentOf(owners[c.id]);
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={selected === c.id}
                onClick={() => setSelected(c.id)}
                className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors", selected === c.id ? "bg-emerald-500/8" : "hover:bg-[var(--m-bg-secondary)]")}
              >
                <Avatar name={c.name} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-[var(--m-text-heading)]">{c.name}</span>
                  <span className="block truncate text-[12px] text-[var(--m-text-tertiary)]">{c.last}</span>
                </span>
                {owner ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--m-border-primary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--m-text-secondary)]">
                    <Avatar name={owner.name} color={owner.color} size="sm" /> {owner.name}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Unassigned</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--m-border-primary)] px-4 py-3">
        <span className="text-[11px] font-semibold text-[var(--m-text-tertiary)]">Assign {chat.name.split(" ")[0]} to</span>
        {AGENTS.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={owners[selected] === a.id}
            onClick={() => assign(a.id)}
            className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors", owners[selected] === a.id ? "border-emerald-600 bg-emerald-600 text-[#ffffff]" : "border-[var(--m-border-primary)] text-[var(--m-text-secondary)] hover:border-emerald-500/50")}
          >
            {a.name}{"you" in a ? " (you)" : ""}
          </button>
        ))}
        {owners[selected] && (
          <button type="button" onClick={() => assign(null)} className="text-[11px] font-semibold text-[var(--m-text-tertiary)] underline-offset-2 hover:underline">
            Unassign
          </button>
        )}
      </div>
    </Panel>
  );
}

/* ── 02 Filters ─────────────────────────────────────────────────────── */

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "unread", label: "Unread", test: (c: Chat) => c.unread > 0 },
  { id: "mine", label: "Assigned to me", test: (c: Chat) => c.agent === "priya" && c.status !== "resolved" },
  { id: "unassigned", label: "Unassigned", test: (c: Chat) => !c.agent && c.status !== "resolved" },
  { id: "resolved", label: "Resolved", test: (c: Chat) => c.status === "resolved" },
  { id: "starred", label: "Starred", test: (c: Chat) => !!c.starred },
] as const;

export function FiltersMockup() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const f = FILTERS.find((x) => x.id === filter)!;
  const list = CHATS.filter(f.test);
  return (
    <Panel caption={`${list.length} ${list.length === 1 ? "chat" : "chats"} in "${f.label}". Counts update live as your team works.`}>
      <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--m-border-primary)] px-3 py-2.5">
        {FILTERS.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === filter}
            onClick={() => setFilter(x.id)}
            className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition-colors", x.id === filter ? "bg-[#d9fdd3] text-[#0b5c3b]" : "bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)] hover:bg-emerald-500/10")}
          >
            {x.label}
            <span className="tabular-nums opacity-70">{CHATS.filter(x.test).length}</span>
          </button>
        ))}
      </div>
      <ul className="min-h-[200px] divide-y divide-[var(--m-border-primary)]">
        {list.map((c) => <ChatRow key={c.id} chat={c} />)}
      </ul>
    </Panel>
  );
}

export function ChatRow({ chat, active, onClick }: { chat: Chat; active?: boolean; onClick?: () => void }) {
  const owner = agentOf(chat.agent);
  const body = (
    <>
      <Avatar name={chat.name} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-[13px] font-bold text-[var(--m-text-heading)]">{chat.name}</span>
          <span className={cn("shrink-0 text-[10px]", chat.unread ? "font-bold text-emerald-600" : "text-[var(--m-text-tertiary)]")}>{chat.time}</span>
        </span>
        <span className="mt-0.5 flex items-center justify-between gap-2">
          <span className="truncate text-[12px] text-[var(--m-text-tertiary)]">{chat.last}</span>
          <span className="flex shrink-0 items-center gap-1">
            {chat.starred && <Star className="size-3 fill-amber-400 text-amber-400" aria-label="Starred" />}
            {chat.status === "ai" && <Bot className="size-3.5 text-sky-600" aria-label="AI is replying" />}
            {owner && <Avatar name={owner.name} color={owner.color} size="sm" />}
            {chat.unread > 0 && <span className="grid size-4 place-items-center rounded-full bg-[#25d366] text-[9px] font-bold text-[#ffffff]">{chat.unread}</span>}
          </span>
        </span>
      </span>
    </>
  );
  return (
    <li>
      {onClick ? (
        <button type="button" aria-pressed={active} onClick={onClick} className={cn("flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors", active ? "bg-emerald-500/8" : "hover:bg-[var(--m-bg-secondary)]")}>
          {body}
        </button>
      ) : (
        <div className="flex items-center gap-3 px-3 py-2.5">{body}</div>
      )}
    </li>
  );
}

/* ── 03 Internal notes ──────────────────────────────────────────────── */

type Line = { id: number; kind: "customer" | "reply" | "note"; text: string };

export function NotesMockup() {
  const [mode, setMode] = useState<"reply" | "note">("note");
  const [draft, setDraft] = useState("Called her back. She prefers Friday after 4 pm.");
  const [lines, setLines] = useState<Line[]>([{ id: 0, kind: "customer", text: "Can I move my visit to Friday?" }]);

  const send = () => {
    if (!draft.trim()) return;
    setLines((l) => [...l, { id: l.length, kind: mode === "note" ? "note" : "reply", text: draft.trim() }]);
    setDraft(mode === "note" ? "Sure Ananya, Friday at 4:30 PM is booked for you." : "");
    if (mode === "note") setMode("reply");
  };

  return (
    <Panel caption={lines.some((l) => l.kind === "note") ? "Notes stay inside your team. The customer only sees replies." : "Write a note for your team, then switch to Reply."}>
      <ChatBg className="min-h-[190px]">
        {lines.map((l) =>
          l.kind === "note" ? (
            <div key={l.id} className="mx-auto w-full max-w-[90%] rounded-lg border border-amber-300 bg-[#fff7d6] px-3 py-2 text-[12px] text-[#54450f]">
              <span className="mb-0.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide"><Lock className="size-3" aria-hidden /> Internal note · Priya</span>
              {l.text}
            </div>
          ) : (
            <Bubble key={l.id} from={l.kind === "customer" ? "customer" : "agent"} note={l.kind === "reply" ? "Sent to customer" : undefined}>{l.text}</Bubble>
          )
        )}
      </ChatBg>
      <div className="space-y-2 border-t border-[var(--m-border-primary)] p-3">
        <div className="flex w-fit overflow-hidden rounded-md border border-[var(--m-border-primary)] text-[11px] font-bold">
          {(["reply", "note"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={cn("px-3 py-1", mode === m ? (m === "note" ? "bg-amber-100 text-amber-800" : "bg-[#d9fdd3] text-[#0b5c3b]") : "text-[var(--m-text-tertiary)]")}>
              {m === "reply" ? "Reply" : "Internal note"}
            </button>
          ))}
        </div>
        <Composer value={draft} onChange={setDraft} onSend={send} placeholder={mode === "note" ? "Note for your team…" : "Type a message"} tone={mode === "note" ? "note" : "reply"} />
      </div>
    </Panel>
  );
}

export function Composer({ value, onChange, onSend, placeholder, tone = "reply", disabled }: { value: string; onChange: (v: string) => void; onSend: () => void; placeholder: string; tone?: "reply" | "note"; disabled?: boolean }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
      className={cn("flex items-center gap-2 rounded-lg border px-3 py-1.5", tone === "note" ? "border-amber-300 bg-[#fffbeb]" : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)]")}
    >
      <input
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent py-1 text-base text-[var(--m-text-primary)] outline-none placeholder:text-[var(--m-text-tertiary)] disabled:cursor-not-allowed sm:text-[12px]"
      />
      <button type="submit" disabled={disabled || !value.trim()} aria-label={tone === "note" ? "Save note" : "Send"} className="grid size-7 shrink-0 place-items-center rounded-full bg-[#00a884] text-[#ffffff] disabled:opacity-40">
        {tone === "note" ? <StickyNote className="size-3.5" /> : <Send className="size-3.5" />}
      </button>
    </form>
  );
}

/* ── 04 Quick replies ───────────────────────────────────────────────── */

const QUICK = [
  { shortcut: "hours", text: "We're open Monday to Saturday, 10 AM to 8 PM, and Sunday 10 AM to 2 PM." },
  { shortcut: "price", text: "Our full price list is here: chatnexgen.online/book/your-business" },
  { shortcut: "address", text: "We're at Shop 4, Lane 7, Koregaon Park, Pune. Google Maps: maps.app.goo.gl/xyz" },
  { shortcut: "thanks", text: "Thank you for choosing us! Reply here any time if you need anything." },
];

export function QuickRepliesMockup() {
  const [draft, setDraft] = useState("/");
  const [sent, setSent] = useState<string[]>([]);
  const query = draft.startsWith("/") ? draft.slice(1).toLowerCase() : null;
  const matches = query === null ? [] : QUICK.filter((q) => q.shortcut.includes(query) || q.text.toLowerCase().includes(query));
  return (
    <Panel caption={sent.length ? "Sent in two keystrokes. Save your own replies with any shortcut." : "Type / and a word, then pick a saved reply."}>
      <ChatBg className="min-h-[150px]">
        <Bubble from="customer">Hi, what time do you close today?</Bubble>
        {sent.map((t, i) => <Bubble key={i} from="agent" note="Just now">{t}</Bubble>)}
      </ChatBg>
      <div className="relative border-t border-[var(--m-border-primary)] p-3">
        {matches.length > 0 && (
          <ul className="mb-2 overflow-hidden rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] shadow-lg" aria-label="Quick replies">
            <li className="flex items-center gap-1.5 border-b border-[var(--m-border-primary)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[var(--m-text-tertiary)]"><Zap className="size-3" aria-hidden /> Quick replies</li>
            {matches.map((q) => (
              <li key={q.shortcut}>
                <button type="button" onClick={() => setDraft(q.text)} className="flex w-full items-baseline gap-2 px-3 py-2 text-left hover:bg-emerald-500/8">
                  <span className="shrink-0 font-mono text-[11px] font-bold text-emerald-700">/{q.shortcut}</span>
                  <span className="truncate text-[12px] text-[var(--m-text-secondary)]">{q.text}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <Composer
          value={draft}
          onChange={setDraft}
          placeholder="Type / for quick replies"
          onSend={() => {
            if (draft.startsWith("/")) return;
            setSent((s) => [...s, draft]);
            setDraft("/");
          }}
        />
      </div>
    </Panel>
  );
}

/* ── 05 AI help while typing ────────────────────────────────────────── */

const SUGGESTIONS = [
  "Yes, the 2 BHK on the 6th floor is still available. Would you like to visit this weekend?",
  "It is! Shall I send you the floor plan and price sheet here?",
  "Yes, one unit is left. When would you like to see it?",
];
const POLISH: Record<string, string> = {
  Professional: "Thank you for your interest. The 2 BHK apartment is still available. May I schedule a site visit for you this weekend?",
  Friendly: "Great news, it's still available! 😊 Want to come and see it this weekend?",
  Concise: "Yes, still available. Visit this weekend?",
  "Fix grammar": "Yes, it is still available. Do you want to visit on Sunday?",
};

export function AiAssistMockup() {
  const [draft, setDraft] = useState("ya its still availble, u want to visit sunday?");
  const [loading, setLoading] = useState(false);
  const [chips, setChips] = useState<string[]>([]);
  const [note, setNote] = useState("Ask AI for reply ideas, or polish your own draft.");

  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => {
      setChips(SUGGESTIONS);
      setLoading(false);
      setNote("Three ideas based on the chat. Tap one to use it.");
    }, 700);
    return () => clearTimeout(t);
  }, [loading]);

  return (
    <Panel caption={note}>
      <ChatBg className="min-h-[110px]">
        <Bubble from="customer">Hi, is the 2 BHK in Baner still available?</Bubble>
      </ChatBg>
      <div className="space-y-2.5 border-t border-[var(--m-border-primary)] p-3">
        {chips.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {chips.map((s) => (
              <button key={s} type="button" onClick={() => { setDraft(s); setChips([]); setNote("Edit it if you like, then send."); }} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-1.5 text-left text-[12px] text-[var(--m-text-secondary)] hover:border-emerald-500">
                {s}
              </button>
            ))}
          </div>
        )}
        <Composer value={draft} onChange={setDraft} onSend={() => setNote("This is a demo, so nothing was sent.")} placeholder="Type a message" />
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" disabled={loading} onClick={() => { setLoading(true); setNote("Reading the conversation…"); }} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-[#ffffff] disabled:opacity-60">
            <Sparkles className="size-3" aria-hidden /> {loading ? "Thinking…" : "Suggest replies"}
          </button>
          {Object.keys(POLISH).map((k) => (
            <button key={k} type="button" onClick={() => { setDraft(POLISH[k]); setNote(`Rewritten: ${k.toLowerCase()}.`); }} className="inline-flex items-center gap-1 rounded-full border border-[var(--m-border-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--m-text-secondary)] hover:border-emerald-500/50">
              <Wand2 className="size-3" aria-hidden /> {k}
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}

/* ── 06 AI and team handover ────────────────────────────────────────── */

const STATUS_TEXT: Record<Status, string> = {
  open: "A human is handling this chat. The AI assistant only sends a holding message.",
  ai: "The AI assistant replies automatically.",
  resolved: "Resolved. The AI assistant answers if the customer writes again.",
};

export function HandoverMockup() {
  const [status, setStatus] = useState<Status>("ai");
  const [lines, setLines] = useState<{ id: number; from: "customer" | "agent" | "system"; text: string; by?: string }[]>([
    { id: 0, from: "customer", text: "What are your Sunday timings?" },
    { id: 1, from: "agent", text: "We're open on Sunday from 10 AM to 2 PM. 😊", by: "AI assistant" },
  ]);
  const asked = lines.some((l) => l.from === "system");

  const askHuman = () => {
    setLines((l) => [
      ...l,
      { id: l.length, from: "customer", text: "Can I talk to a person, please?" },
      { id: l.length + 1, from: "agent", text: "Of course! I've told our team, and someone will reply here shortly.", by: "AI assistant" },
      { id: l.length + 2, from: "system", text: "Neha wants to talk to the team. Your team gets a notification." },
    ]);
    setStatus("open");
  };

  return (
    <Panel caption={STATUS_TEXT[status]}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--m-border-primary)] px-4 py-2.5">
        <span className="flex items-center gap-2 text-[13px] font-bold text-[var(--m-text-heading)]"><Avatar name="Neha Joshi" /> Neha Joshi</span>
        <div className="flex overflow-hidden rounded-md border border-[var(--m-border-primary)] text-[11px] font-bold" role="group" aria-label="Chat status">
          {([["open", "Open"], ["ai", "AI"], ["resolved", "Resolved"]] as const).map(([v, label]) => (
            <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(v)} className={cn("px-2.5 py-1", status === v ? "bg-[#d9fdd3] text-[#0b5c3b]" : "text-[var(--m-text-tertiary)] hover:bg-[var(--m-bg-secondary)]")}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <ChatBg className="min-h-[200px]">
        {lines.map((l) =>
          l.from === "system" ? (
            <p key={l.id} className="mx-auto rounded-md bg-[#fff5d6] px-2.5 py-1 text-center text-[11px] text-[#54450f]">{l.text}</p>
          ) : (
            <Bubble key={l.id} from={l.from} note={l.by}>{l.text}</Bubble>
          )
        )}
      </ChatBg>
      {!asked && (
        <div className="border-t border-[var(--m-border-primary)] p-3">
          <button type="button" onClick={askHuman} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--m-border-primary)] px-3 py-1.5 text-[11px] font-bold text-[var(--m-text-secondary)] hover:border-emerald-500/50">
            <UserRound className="size-3.5" aria-hidden /> Play: the customer asks for a person
          </button>
        </div>
      )}
    </Panel>
  );
}

/* ── 07 Labels and customer context ─────────────────────────────────── */

const LABEL_CHOICES = [
  { name: "Hot lead", color: "#ef4444" },
  { name: "VIP", color: "#f59e0b" },
  { name: "Follow up", color: "#0ea5e9" },
  { name: "Paid", color: "#10b981" },
];

export function ContextMockup() {
  const [labels, setLabels] = useState<string[]>(["Hot lead"]);
  const toggle = (n: string) => setLabels((l) => (l.includes(n) ? l.filter((x) => x !== n) : [...l, n]));
  return (
    <Panel caption="Labels, deals, bookings and notes sit next to the chat, so nobody asks the customer twice.">
      <div className="grid gap-0 sm:grid-cols-2">
        <div className="border-b border-[var(--m-border-primary)] p-4 sm:border-b-0 sm:border-r">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[var(--m-text-tertiary)]"><Tag className="size-3" aria-hidden /> Labels</p>
          <div className="flex flex-wrap gap-1.5">
            {LABEL_CHOICES.map((l) => {
              const on = labels.includes(l.name);
              return (
                <button key={l.name} type="button" aria-pressed={on} onClick={() => toggle(l.name)} className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors", on ? "text-[#ffffff]" : "border-dashed border-[var(--m-border-secondary)] text-[var(--m-text-tertiary)]")} style={on ? { background: l.color, borderColor: l.color } : undefined}>
                  {on ? <Check className="size-3" aria-hidden /> : <Plus className="size-3" aria-hidden />} {l.name}
                </button>
              );
            })}
          </div>
          <p className="mb-2 mt-4 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[var(--m-text-tertiary)]"><StickyNote className="size-3" aria-hidden /> Internal notes</p>
          <p className="rounded-md bg-[#fff7d6] px-2.5 py-2 text-[12px] text-[#54450f]">Budget up to ₹85 lakh. Wife decides on Sunday. <span className="text-[10px] opacity-70">· Amit</span></p>
        </div>
        <div className="space-y-3 p-4 text-[12px]">
          <div className="flex items-center gap-3">
            <Avatar name="Rohan Mehta" />
            <div>
              <p className="text-[13px] font-bold text-[var(--m-text-heading)]">Rohan Mehta</p>
              <p className="text-[11px] text-[var(--m-text-tertiary)]">+91 98220 41234</p>
            </div>
          </div>
          <dl className="space-y-2">
            {[
              ["Pipeline", "Site visit scheduled"],
              ["Deal value", "₹78,00,000"],
              ["Booking", "Sunday, 11:00 AM"],
              ["Assigned to", "Amit"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-[var(--m-border-primary)] pb-1.5 last:border-0">
                <dt className="text-[var(--m-text-tertiary)]">{k}</dt>
                <dd className="font-semibold text-[var(--m-text-heading)]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Panel>
  );
}

/* ── 08 The 24-hour window ──────────────────────────────────────────── */

export function WindowMockup() {
  const [hours, setHours] = useState(20);
  const [template, setTemplate] = useState(false);
  const open = hours < 24;
  const left = useMemo(() => 24 - hours, [hours]);
  return (
    <Panel caption={open ? `Free replies are allowed for ${left} more ${left === 1 ? "hour" : "hours"}.` : template ? "Template sent. When the customer replies, the window opens again." : "The window has closed. Only an approved template can start the chat again."}>
      <div className="space-y-2 border-b border-[var(--m-border-primary)] px-4 py-3">
        <label htmlFor="window-hours" className="flex items-center justify-between text-[12px] font-semibold text-[var(--m-text-secondary)]">
          Time since the customer&apos;s last message <span className="tabular-nums text-[var(--m-text-heading)]">{hours} h</span>
        </label>
        <input id="window-hours" type="range" min={0} max={30} value={hours} onChange={(e) => { setHours(Number(e.target.value)); setTemplate(false); }} className="w-full accent-emerald-600" />
      </div>
      <ChatBg className="min-h-[120px]">
        <Bubble from="customer" note={`${hours} h ago`}>Please send me the quotation.</Bubble>
        {template && (
          <Bubble from="agent" note="Template · Just now">
            <span className="mb-1 flex items-center gap-1 text-[10px] font-bold text-[#0b5c3b]"><FileText className="size-3" aria-hidden /> follow_up_quote</span>
            Hi Imran, your quotation is ready. Reply YES and we&apos;ll share it here.
          </Bubble>
        )}
      </ChatBg>
      <div className="space-y-2 border-t border-[var(--m-border-primary)] p-3">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold", open ? "bg-emerald-500/10 text-emerald-700" : "bg-rose-500/10 text-rose-700")}>
          <Clock className="size-3" aria-hidden /> {open ? `Window: ${left}h left` : "Window closed"}
        </span>
        {open ? (
          <Composer value="Sure, sending it now." onChange={() => undefined} onSend={() => undefined} placeholder="Type a message" />
        ) : (
          <button type="button" onClick={() => setTemplate(true)} disabled={template} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[12px] font-bold text-[#ffffff] disabled:opacity-50">
            <FileText className="size-3.5" aria-hidden /> {template ? "Template sent" : "Send an approved template"}
          </button>
        )}
      </div>
    </Panel>
  );
}

/** Hero picture: the inbox itself, with a clickable chat list. */
export function HeroInbox() {
  const [active, setActive] = useState("rohan");
  const chat = CHATS.find((c) => c.id === active)!;
  const owner = agentOf(chat.agent);
  return (
    <div className="overflow-hidden rounded-t-2xl border border-b-0 border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] shadow-[0_-10px_60px_rgba(0,201,117,0.12)]">
      <div className="flex items-center gap-1.5 border-b border-[var(--m-border-primary)] px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-rose-400" aria-hidden />
        <span className="size-2.5 rounded-full bg-amber-400" aria-hidden />
        <span className="size-2.5 rounded-full bg-emerald-400" aria-hidden />
        <span className="ml-3 text-[11px] font-semibold text-[var(--m-text-tertiary)]">Team inbox · your business number</span>
        <span className="ml-auto flex -space-x-1.5">
          {AGENTS.map((a) => <span key={a.id} className="rounded-full ring-2 ring-[var(--m-bg-primary)]"><Avatar name={a.name} color={a.color} size="sm" /></span>)}
        </span>
      </div>
      <div className="grid sm:grid-cols-[230px_1fr]">
        <ul className="divide-y divide-[var(--m-border-primary)] border-b border-[var(--m-border-primary)] sm:border-b-0 sm:border-r" aria-label="Conversations">
          {CHATS.slice(0, 4).map((c) => <ChatRow key={c.id} chat={c} active={c.id === active} onClick={() => setActive(c.id)} />)}
        </ul>
        <div className="hidden flex-col sm:flex">
          <div className="flex items-center gap-2 border-b border-[var(--m-border-primary)] px-3 py-2">
            <Avatar name={chat.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-bold text-[var(--m-text-heading)]">{chat.name}</span>
              <span className="block text-[10px] text-[var(--m-text-tertiary)]">{chat.status === "ai" ? "AI assistant is replying" : owner ? `Assigned to ${owner.name}` : "Unassigned"}</span>
            </span>
          </div>
          <ChatBg className="flex-1">
            <Bubble from="customer" note={chat.time}>{chat.last}</Bubble>
            {chat.status === "ai" ? (
              <Bubble from="agent" note="AI assistant">We&apos;re open on Sunday from 10 AM to 2 PM. 😊</Bubble>
            ) : owner ? (
              <Bubble from="agent" note={owner.name}>Let me check that for you right away.</Bubble>
            ) : (
              <div className="mx-auto mt-auto flex items-center gap-1.5 rounded-full bg-[#ffffff] px-3 py-1 text-[11px] font-semibold text-[#54656f] shadow-xs">
                <X className="size-3" aria-hidden /> Nobody has picked this up yet
              </div>
            )}
          </ChatBg>
        </div>
      </div>
    </div>
  );
}
