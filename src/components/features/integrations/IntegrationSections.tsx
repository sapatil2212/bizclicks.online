"use client";

import { ClipboardCopy, Download, FileSpreadsheet, KeyRound, Megaphone, MessageCircle, Star, Webhook, Zap } from "lucide-react";
import { AdLeadDemo, ImportDemo } from "@/components/features/crm/CrmDemos";
import { BeforeAfter, FeatureExplorer, FeatureHero, HeroWindow, SetupSteps, type ExplorerItem } from "@/components/features/feature-page/kit";
import { HeroHub, ReviewsLinkDemo, SheetsDemo, WebhookDemo, WhatsAppApiDemo } from "./IntegrationDemos";

/* /integrations page sections. Only connections that exist in the product are listed. */

export function IntegrationsHero() {
  return (
    <FeatureHero
      eyebrow="Integrations · Official APIs"
      title="Connect WhatsApp to"
      accent="the tools you already use."
      text="Run on Meta's official WhatsApp API, capture leads from your ads, copy every lead and booking into Google Sheets and send data to your own systems with webhooks."
      trust={["Official Meta Cloud API", "No code for Google Sheets", "Webhooks for developers"]}
      visual={
        <HeroWindow title="Integrations">
          <HeroHub />
        </HeroWindow>
      }
    />
  );
}

export function IntegrationsBeforeAfter() {
  return (
    <BeforeAfter
      eyebrow="Why connect"
      title="Stop copying data between apps by hand"
      text="When WhatsApp is cut off from the rest of your business, someone spends their day copying numbers and bookings from one screen to another."
      before="Copy and paste"
      after="Connected with ChatNexGen"
      rows={[
        { before: "Ad leads land in a phone and are noted down later.", after: "Click-to-WhatsApp ad leads become contacts and deals instantly.", icon: Megaphone },
        { before: "Someone types every booking into a spreadsheet.", after: "New leads and bookings appear in your Google Sheet by themselves.", icon: FileSpreadsheet },
        { before: "Your own software never hears about WhatsApp leads.", after: "Automations post to your systems with a webhook.", icon: Webhook },
        { before: "Old customer lists stay stuck in files.", after: "AI imports sheets, documents and photos, and you can export as CSV.", icon: Download },
        { before: "Unofficial WhatsApp tools put your number at risk.", after: "Everything runs on Meta's official WhatsApp Cloud API.", icon: MessageCircle },
      ]}
    />
  );
}

const FEATURES: ExplorerItem[] = [
  { id: "whatsapp", title: "WhatsApp Business API", shortTitle: "WhatsApp API", desc: "Connect your number to Meta's official WhatsApp Cloud API with your Phone Number ID, Business Account ID and access token, then test it in one click.", highlight: "Official, with no ban risk from unofficial tools", icon: MessageCircle, demo: WhatsAppApiDemo },
  { id: "ads", title: "Click-to-WhatsApp Ads", shortTitle: "Meta ads", desc: "People who tap your Facebook or Instagram ad become contacts and deals, and the AI knows which ad they came from.", highlight: "Ad leads straight into your CRM", icon: Megaphone, demo: AdLeadDemo },
  { id: "sheets", title: "Google Sheets", shortTitle: "Sheets", desc: "Connect a Google Sheet with a ready-made Apps Script. New leads and bookings are added as rows, and you can send the last 30 days in one go.", highlight: "No code, live rows", icon: FileSpreadsheet, demo: SheetsDemo },
  { id: "webhooks", title: "Webhooks from Automations", shortTitle: "Webhooks", desc: "Add a Send webhook step to any automation to post to your own URL, with your own headers and body.", highlight: "Connect your own software", icon: Webhook, demo: WebhookDemo },
  { id: "reviews", title: "Google Reviews", shortTitle: "Reviews", desc: "Add your Google review link once. ChatNexGen creates a review page and QR codes that send happy customers to Google.", highlight: "More reviews from every visit", icon: Star, demo: ReviewsLinkDemo },
  { id: "import", title: "Import and Export", shortTitle: "Import", desc: "Bring contacts in from CSV, Excel, PDF, Word or photos with AI, and download them as CSV whenever you need.", highlight: "Your data, in and out", icon: Download, demo: ImportDemo },
];

export function IntegrationsFeatures() {
  return <FeatureExplorer title="Integrations: What You Can Connect" label="Integrations" items={FEATURES} />;
}

export function IntegrationsSetup() {
  return (
    <SetupSteps
      eyebrow="Set up in minutes"
      title="Connect once, then forget about it"
      text="Every integration is set up from the Integrations page in your dashboard, with a guide for each step."
      steps={[
        { title: "Connect WhatsApp", text: "Paste your Phone Number ID, Business Account ID and permanent token from Meta.", icon: KeyRound },
        { title: "Add Google Sheets", text: "Copy the ready-made Apps Script into your sheet and paste its link back.", icon: ClipboardCopy },
        { title: "Automate the rest", text: "Use automations and webhooks to send data wherever it needs to go.", icon: Zap },
      ]}
    />
  );
}

