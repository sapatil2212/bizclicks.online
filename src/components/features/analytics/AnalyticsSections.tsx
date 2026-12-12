"use client";

import { Activity, BarChart3, CalendarCheck, Eye, LayoutDashboard, ListChecks, Megaphone, PieChart, QrCode, Send, Star, Workflow } from "lucide-react";
import { ReportsDemo } from "@/components/features/crm/CrmDemos";
import { BeforeAfter, FeatureExplorer, FeatureHero, HeroWindow, SetupSteps, type ExplorerItem } from "@/components/features/feature-page/kit";
import { ActivityDemo, BookingsDemo, CampaignDemo, HeroDashboard, LogsDemo, OverviewDemo, RecipientsDemo, ReviewsDemo } from "./AnalyticsDemos";

/* /analytics page sections. Every number shown is sample data; every report exists in the dashboard. */

export function AnalyticsHero() {
  return (
    <FeatureHero
      eyebrow="Analytics · Live from your WhatsApp"
      title="See what is working on"
      accent="WhatsApp, at a glance."
      text="New contacts, chats, bookings, campaign results, deals and reviews in one dashboard. Compare any period with the one before and see exactly where to act."
      trust={["Updates as messages arrive", "7, 14, 30 or 90 days", "Reports for every campaign"]}
      visual={
        <HeroWindow title="Dashboard · last 30 days">
          <HeroDashboard />
        </HeroWindow>
      }
    />
  );
}

export function AnalyticsBeforeAfter() {
  return (
    <BeforeAfter
      eyebrow="Why it matters"
      title="Stop guessing which messages bring customers"
      text="On a normal WhatsApp phone you see blue ticks one chat at a time. Here you see the whole business, and what changed."
      before="Guesswork"
      after="ChatNexGen analytics"
      rows={[
        { before: "You count blue ticks one chat at a time.", after: "Every campaign shows delivered, read, replied and failed in one place.", icon: Send },
        { before: "Failed messages go unnoticed.", after: "Each failed message shows Meta's reason, so you can fix it.", icon: Eye },
        { before: "You don't know if this month is better than last.", after: "Every number is compared with the period before it.", icon: BarChart3 },
        { before: "Bookings and leads are counted by hand.", after: "Bookings by status and service, and deal values by stage, are counted for you.", icon: CalendarCheck },
        { before: "You can't tell which QR code or standee works.", after: "Scans and Google review opens are counted for each QR code.", icon: QrCode },
      ]}
    />
  );
}

const FEATURES: ExplorerItem[] = [
  { id: "overview", title: "Business Overview", shortTitle: "Overview", desc: "New contacts, open and unread chats, bookings and AI replies for the last 7, 14, 30 or 90 days, each compared with the period before.", highlight: "Your business on one screen", icon: LayoutDashboard, demo: OverviewDemo },
  { id: "activity", title: "Message Activity", shortTitle: "Activity", desc: "Messages received and sent each day, so you can see your busy days and plan your team around them.", highlight: "Spot your busiest days", icon: Activity, demo: ActivityDemo },
  { id: "campaigns", title: "Campaign Results", shortTitle: "Campaigns", desc: "For every campaign: how many people it reached, how many read it and replied, and how many messages failed.", highlight: "Delivered, read, replied, failed", icon: Megaphone, demo: CampaignDemo },
  { id: "recipients", title: "Delivery for Every Person", shortTitle: "Recipients", desc: "See the status of each recipient, with Meta's reason when a message did not go through.", highlight: "Know why a message failed", icon: ListChecks, demo: RecipientsDemo },
  { id: "bookings", title: "Booking Reports", shortTitle: "Bookings", desc: "Bookings by status and by service, with the trend against the previous period and what is coming up next.", highlight: "What sells and what cancels", icon: CalendarCheck, demo: BookingsDemo },
  { id: "pipeline", title: "Sales Pipeline Reports", shortTitle: "Pipeline", desc: "Pipeline value, weighted value, and the deals won and lost this month, straight from your CRM.", highlight: "Know what is likely to close", icon: PieChart, demo: ReportsDemo },
  { id: "reviews", title: "Google Review Results", shortTitle: "Reviews", desc: "Scans, written reviews and Google opens for each QR code and review campaign, so you know which ones work.", highlight: "Results for every QR code", icon: Star, demo: ReviewsDemo },
  { id: "logs", title: "Automation and Flow Logs", shortTitle: "Logs", desc: "Every automation and chatbot flow run is logged step by step, with the reason when something stopped.", highlight: "See exactly what ran", icon: Workflow, demo: LogsDemo },
];

export function AnalyticsFeatures() {
  return <FeatureExplorer title="Analytics: Key Reports" label="Analytics reports" items={FEATURES} />;
}

export function AnalyticsSetup() {
  return (
    <SetupSteps
      eyebrow="Nothing to set up"
      title="Your reports fill themselves"
      text="There are no tracking codes to add. Analytics are built from the messages, bookings and deals already in your account."
      steps={[
        { title: "Connect your number", text: "Link your WhatsApp Business number once from your dashboard.", icon: Send },
        { title: "Chat, book and send", text: "Every message, booking, campaign and deal is counted as it happens.", icon: Activity },
        { title: "Read and act", text: "Open the dashboard or any campaign to see what worked, and do more of it.", icon: BarChart3 },
      ]}
    />
  );
}
