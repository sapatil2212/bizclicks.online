"use client";

import { BellRing, BookUser, FileSpreadsheet, KanbanSquare, LayoutTemplate, Megaphone, PieChart, Sparkles, Tags, Upload, Users, Workflow } from "lucide-react";
import { BeforeAfter, FeatureExplorer, FeatureHero, HeroWindow, SetupSteps, type ExplorerItem } from "@/components/features/feature-page/kit";
import { AdLeadDemo, ContactsDemo, FollowUpDemo, ImportDemo, PipelineBoard, PipelineDemo, ReportsDemo, SegmentsDemo, TemplatesDemo } from "./CrmDemos";

/* /crm page sections. Claims match the real Contacts and Pipelines pages. */

export function CrmHero() {
  return (
    <FeatureHero
      eyebrow="WhatsApp CRM · Contacts and Pipelines"
      title="Turn WhatsApp chats into"
      accent="closed deals."
      text="Every person who messages you becomes a contact. Tag them, track each deal through your own stages and let follow-ups go out by themselves, so no lead is forgotten."
      trust={["Contacts saved from every chat", "Ready-made pipelines", "AI imports your old lists"]}
      visual={
        <HeroWindow title="Pipelines · Property sales">
          <div className="p-3">
            <PipelineBoard compact />
            <p className="mt-2 px-1 text-[11px] text-[var(--m-text-tertiary)]">Click a deal to move it along.</p>
          </div>
        </HeroWindow>
      }
    />
  );
}

export function CrmBeforeAfter() {
  return (
    <BeforeAfter
      eyebrow="Why a WhatsApp CRM"
      title="Leads live in chats, not in spreadsheets"
      text="Customers ask, compare and decide on WhatsApp. When the details sit in phones and notebooks, good leads go cold."
      before="Phone, Excel and memory"
      after="ChatNexGen CRM"
      rows={[
        { before: "Numbers are saved by hand, if at all.", after: "Everyone who messages you is saved as a contact automatically.", icon: BookUser },
        { before: "Old customer lists sit in Excel files and photos of registers.", after: "AI reads your sheets, photos and documents and imports the contacts.", icon: Upload },
        { before: "Nobody knows which leads are close to buying.", after: "Every deal sits on a board with its stage and value.", icon: KanbanSquare },
        { before: "Quiet leads are simply forgotten.", after: "Friendly follow-ups go out by themselves when a lead stops replying.", icon: BellRing },
        { before: "Offers go to everyone, or to no one.", after: "Tags group your contacts so each campaign reaches the right people.", icon: Tags },
      ]}
    />
  );
}

const FEATURES: ExplorerItem[] = [
  { id: "contacts", title: "Every Contact in One Place", shortTitle: "Contacts", desc: "Each person who messages your number is saved with their chats, tags, notes and deals. Search by name, number or tag.", highlight: "Saved from every chat automatically", icon: Users, demo: ContactsDemo },
  { id: "import", title: "AI Contact Import", shortTitle: "AI import", desc: "Upload an Excel or CSV file, a PDF, or even a photo of a business card or register. AI finds the names and numbers and skips duplicates.", highlight: "Sheets, documents and photos", icon: FileSpreadsheet, demo: ImportDemo },
  { id: "segments", title: "Tags and Groups", shortTitle: "Tags", desc: "Tag contacts by interest, city or status. Pick the tags to include and the ones to leave out, and send that group a campaign.", highlight: "Build a group in two clicks", icon: Tags, demo: SegmentsDemo },
  { id: "pipeline", title: "Deal Pipelines", shortTitle: "Pipelines", desc: "Track every deal on a board with your own stages and values. Drag deals along as they progress.", highlight: "See every deal at a glance", icon: KanbanSquare, demo: PipelineDemo },
  { id: "templates", title: "Ready-Made and AI Pipelines", shortTitle: "Templates", desc: "Start from a pipeline made for property, admissions, online orders, patients or agencies, or describe your business and let AI design the stages.", highlight: "Set up in under a minute", icon: LayoutTemplate, demo: TemplatesDemo },
  { id: "ads", title: "Ad Leads Become Deals", shortTitle: "Ad leads", desc: "When someone messages you from a Click-to-WhatsApp ad, they are saved as a contact, a deal is added to your pipeline and AI replies about that ad.", highlight: "From ad tap to deal automatically", icon: Megaphone, demo: AdLeadDemo },
  { id: "followup", title: "Automatic Follow-Ups", shortTitle: "Follow-ups", desc: "When a lead goes quiet, up to three friendly messages go out within 24 hours. They stop as soon as the customer replies or says no.", highlight: "No lead left waiting", icon: Workflow, demo: FollowUpDemo },
  { id: "reports", title: "Pipeline Reports", shortTitle: "Reports", desc: "See your pipeline value, weighted value, average deal size and what was won or lost this month.", highlight: "Know what is likely to close", icon: PieChart, demo: ReportsDemo },
];

export function CrmFeatures() {
  return <FeatureExplorer title="WhatsApp CRM: Key Features" label="CRM features" items={FEATURES} />;
}

export function CrmSetup() {
  return (
    <SetupSteps
      eyebrow="Set up in minutes"
      title="From scattered chats to a clear pipeline"
      text="Bring in the customers you already have, choose your stages and let new leads flow in from WhatsApp."
      steps={[
        { title: "Bring in your contacts", text: "Import a CSV or Excel file, or let AI read your documents and photos.", icon: Upload },
        { title: "Pick a pipeline", text: "Choose a ready-made pipeline or let AI design stages for your business.", icon: Sparkles },
        { title: "Let the chats flow in", text: "New WhatsApp leads are saved, tagged and followed up while you work the deals.", icon: KanbanSquare },
      ]}
    />
  );
}
