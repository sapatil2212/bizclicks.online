"use client";

import { Bot, Clock, Filter, KeyRound, Smartphone, Sparkles, StickyNote, Tag, UserPlus, Users, Wifi, Zap } from "lucide-react";
import { BeforeAfter, FeatureExplorer, FeatureHero, SetupSteps, type ExplorerItem } from "@/components/features/feature-page/kit";
import { cn } from "@/lib/utils";
import { AiAssistMockup, AssignMockup, ContextMockup, FiltersMockup, HandoverMockup, HeroInbox, NotesMockup, QuickRepliesMockup, WindowMockup } from "./ui/InboxMockups";

/* Shared Team Inbox page sections. Every claim matches the real inbox (src/components/inbox/wa). */

export function InboxHero() {
  return (
    <FeatureHero
      eyebrow="Shared Team Inbox · One WhatsApp number"
      title="One WhatsApp number."
      accent="Your whole team replying."
      text="Stop passing one phone around the office. Everyone on your team answers customers from their own login, sees who is handling each chat and shares notes, while AI covers the rest."
      trust={["Official Meta Cloud API", "Logins for every team member", "Works in any browser"]}
      visual={<HeroInbox />}
    />
  );
}

const BEFORE_AFTER = [
  { before: "One phone sits at the front desk, and only one person can reply.", after: "Everyone replies from their own login on any computer or phone browser.", icon: Smartphone },
  { before: "Two people answer the same customer, or nobody does.", after: "Each chat shows who it is assigned to, and Unassigned shows what is waiting.", icon: Users },
  { before: "Context lives in someone's head and leaves when they go home.", after: "Internal notes, labels, deals and bookings sit next to every chat.", icon: StickyNote },
  { before: "Your team types the same answers fifty times a day.", after: "Saved quick replies and AI suggestions write the reply for you.", icon: Zap },
  { before: "Messages at night wait until morning.", after: "AI answers when your team is away and hands over when a person is needed.", icon: Bot },
];

export function InboxBeforeAfter() {
  return (
    <BeforeAfter
      eyebrow="Why teams switch"
      title="WhatsApp on one phone does not scale"
      text="When every customer message goes to one handset, replies get slow, chats get missed and nobody knows who promised what."
      before="One shared phone"
      after="ChatNexGen team inbox"
      rows={BEFORE_AFTER}
    />
  );
}

const FEATURES: ExplorerItem[] = [
  { id: "assign", title: "Assign Chats to Your Team", shortTitle: "Assign", desc: "Give each conversation an owner. Everyone sees who is handling it, so no customer gets two replies or none.", highlight: "One owner per chat, visible to all", icon: UserPlus, demo: AssignMockup },
  { id: "filters", title: "Smart Views and Filters", shortTitle: "Views", desc: "Jump between All, Unread, Assigned to me, Unassigned, Resolved and Starred. Counts update live as chats move.", highlight: "Live counts for every view", icon: Filter, demo: FiltersMockup },
  { id: "notes", title: "Internal Notes", shortTitle: "Notes", desc: "Leave a note on any chat for your team. Notes are saved with the customer and never sent to them.", highlight: "Private to your team", icon: StickyNote, demo: NotesMockup },
  { id: "quick", title: "Quick Replies", shortTitle: "Quick replies", desc: "Save your common answers with a shortcut. Type / in the message box and pick one to send in seconds.", highlight: "Type / to insert a saved reply", icon: Zap, demo: QuickRepliesMockup },
  { id: "ai", title: "AI Reply Suggestions", shortTitle: "AI help", desc: "Ask AI for reply ideas based on the conversation, or rewrite your own draft to sound professional, friendly or shorter.", highlight: "Suggest, polish and fix grammar", icon: Sparkles, demo: AiAssistMockup },
  { id: "handover", title: "AI and Team Handover", shortTitle: "Handover", desc: "AI answers by itself until a customer asks for a person. Then your team is notified, and AI steps back while you reply.", highlight: "Switch any chat between AI and team", icon: Bot, demo: HandoverMockup },
  { id: "context", title: "Labels and Customer Details", shortTitle: "Labels", desc: "Label chats, and see the customer's details, deals, bookings and notes beside the conversation.", highlight: "The full story next to every chat", icon: Tag, demo: ContextMockup },
  { id: "window", title: "24-Hour Window and Templates", shortTitle: "24h window", desc: "WhatsApp allows free replies for 24 hours after the customer's last message. The inbox shows the time left and offers approved templates after that.", highlight: "Never hit a blocked message", icon: Clock, demo: WindowMockup },
];

export function InboxFeatures() {
  return <FeatureExplorer title="Shared Team Inbox: Key Features" label="Shared inbox features" items={FEATURES} />;
}

const STEPS = [
  { title: "Connect your number", text: "Link your WhatsApp Business number to the official Cloud API from your dashboard.", icon: Wifi },
  { title: "Invite your team", text: "Add team members by email from Settings and give each one a role.", icon: UserPlus },
  { title: "Start replying together", text: "Assign chats, leave notes and let AI cover the hours when nobody is online.", icon: Users },
];

const ROLES = [
  { name: "Agent", text: "Inbox, conversations and contacts. For the people who reply to customers all day.", tone: "bg-emerald-500/10 text-emerald-700" },
  { name: "Manager", text: "Everything an agent has, plus campaigns and sales pipelines.", tone: "bg-sky-500/10 text-sky-700" },
  { name: "Admin", text: "Full access, including settings, team members and billing.", tone: "bg-violet-500/10 text-violet-700" },
];

export function InboxSetup() {
  return (
    <SetupSteps eyebrow="Set up in minutes" title="From one phone to a team inbox in three steps" text="No new phone, no new number. Your customers keep messaging the number they already know." steps={STEPS}>
      <div className="mt-12 rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-6 sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 text-lg font-extrabold text-[var(--m-text-heading)]"><KeyRound className="size-5 text-emerald-500" aria-hidden /> The right access for each person</h3>
          <p className="text-xs text-slate-600">Change a role any time from Settings.</p>
        </div>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {ROLES.map((r) => (
            <li key={r.name} className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4">
              <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold", r.tone)}>{r.name}</span>
              <p className="mt-2 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{r.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </SetupSteps>
  );
}
