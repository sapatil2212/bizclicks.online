"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip, CLINIC, DemoFrame, PanelTitle, PrimaryButton, WhatsAppChat, type ChatMessage } from "./kit";

type Outcome = "visited" | "missed" | "followup";
type Timing = "r_1d" | "r_2h" | "r_1h" | "r_30m";
type Message = Pick<ChatMessage, "from" | "text">;
interface Step {
  id: string;
  when: string;
  what: string;
  messages: Message[];
}

const DR = "Dr. Meera Kulkarni";
const clinic = (text: string): Message => ({ from: "clinic", text });
const patient = (text: string): Message => ({ from: "patient", text });

const OUTCOMES: { id: Outcome; label: string }[] = [
  { id: "visited", label: "Patient visits" },
  { id: "missed", label: "Patient misses it" },
  { id: "followup", label: "Needs a follow-up" },
];

/** Same reminder times, defaults and wording as the product. */
const DEFAULT_ON: Record<Timing, boolean> = { r_1d: true, r_2h: true, r_1h: true, r_30m: false };
const TIMINGS: { id: Timing; when: string; messages: Message[] }[] = [
  { id: "r_1d", when: "1 day before", messages: [clinic(`Reminder: Hello Neha, your appointment with ${DR} at ${CLINIC} is tomorrow, 10:30 AM. Queue no. 5.\n\nPlease reply YES to confirm or RESCHEDULE if you can't make it.`), patient("YES")] },
  { id: "r_2h", when: "2 hours before", messages: [clinic(`Hello Neha, your appointment with ${DR} is in about 2 hours (10:30 AM).\nPlease carry any previous prescriptions or reports.`)] },
  { id: "r_1h", when: "1 hour before", messages: [clinic(`Hello Neha, see you in 1 hour at ${CLINIC} (10:30 AM).\nPlease arrive 10 minutes early.`)] },
  { id: "r_30m", when: "30 minutes before", messages: [clinic(`Hello Neha, your appointment at ${CLINIC} is in 30 minutes (10:30 AM).\nSee you soon!`)] },
];

const BOOKED: Step = {
  id: "booked",
  when: "Right after booking",
  what: "Confirmation",
  messages: [clinic(`Hello Neha,\n\nYour appointment at ${CLINIC} has been booked and confirmed.\n\nClinic queue no.: 5\nDoctor: ${DR}\nDate: Thursday\nTime: 10:30 AM`)],
};
const THANKS: Step = {
  id: "thanks",
  when: "After the visit",
  what: "Thank you and review",
  messages: [clinic(`Thank you for visiting ${CLINIC}, Neha. We hope your consultation with ${DR} went well.\n\nHow was your visit? Please leave us a quick Google review.`)],
};
const AFTER: Record<Outcome, Step[]> = {
  visited: [
    THANKS,
    { id: "checkin", when: "2 days later", what: "Check-in", messages: [clinic(`Hello Neha, this is ${CLINIC}. How are you feeling after your visit? Reply here if you have any questions.`), patient("Much better, thank you!")] },
  ],
  missed: [{ id: "missed", when: "When marked no-show", what: "We missed you", messages: [clinic("Hello Neha, we missed you at your appointment on Thursday, 10:30 AM. Would you like to book a new time?\n\nJust reply here and we will help."), patient("Sorry! Can I come on Friday?")] }],
  followup: [
    THANKS,
    {
      id: "invite",
      when: "When it is due",
      what: "Follow-up invitation",
      messages: [
        clinic(`Hello Neha,\n\n${DR} advised a follow-up visit at ${CLINIC} around Monday.\n\nReply to this message and we will send you the available times for that day.`),
        patient("Yes please"),
        clinic(`${DR} is free on Monday at:\n1. 10:00 AM\n2. 11:30 AM\n3. 5:15 PM\n\nWhich time suits you?`),
      ],
    },
  ],
};

export default function RemindersDemo() {
  const [outcome, setOutcome] = useState<Outcome>("visited");
  const [on, setOn] = useState(DEFAULT_ON);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const steps: Step[] = [BOOKED, ...TIMINGS.filter((t) => on[t.id]).map((t) => ({ id: t.id, when: t.when, what: "Reminder", messages: t.messages })), ...AFTER[outcome]];
  const lastIndex = steps.length - 1;
  const at = Math.min(index, lastIndex);
  const running = playing && at < lastIndex;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setIndex(at + 1), 1600);
    return () => clearTimeout(t);
  }, [running, at]);

  const restart = () => {
    setIndex(0);
    setPlaying(false);
  };
  const play = () => {
    if (running) return setPlaying(false);
    if (at >= lastIndex) setIndex(0);
    setPlaying(true);
  };

  const messages: ChatMessage[] = steps.slice(0, at + 1).flatMap((s) => s.messages.map((m, i) => ({ ...m, id: `${s.id}-${i}`, time: s.when })));

  return (
    <DemoFrame
      onReset={() => {
        setOutcome("visited");
        setOn(DEFAULT_ON);
        restart();
      }}
      className="lg:grid-cols-[1.1fr_1fr]"
    >
      <div className="space-y-5 border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-[var(--m-text-heading)]">What happens to the visit?</legend>
          <div className="flex flex-wrap gap-2">
            {OUTCOMES.map((o) => (
              <Chip
                key={o.id}
                active={o.id === outcome}
                onClick={() => {
                  setOutcome(o.id);
                  restart();
                }}
              >
                {o.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-[var(--m-text-heading)]">Reminders to send</legend>
          <div className="flex flex-wrap gap-2">
            {TIMINGS.map((t) => (
              <Chip
                key={t.id}
                active={on[t.id]}
                onClick={() => {
                  setOn((o) => ({ ...o, [t.id]: !o[t.id] }));
                  restart();
                }}
              >
                {t.when}
              </Chip>
            ))}
          </div>
        </fieldset>
        <div>
          <PanelTitle
            aside={
              <PrimaryButton className="px-3 py-1.5" onClick={play}>
                {running ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
                {running ? "Pause" : "Play"}
              </PrimaryButton>
            }
          >
            Message timeline
          </PanelTitle>
          <ol>
            {steps.map((s, i) => (
              <li key={s.id} className="relative pl-6">
                {i < lastIndex && <span aria-hidden className={cn("absolute left-[7px] top-5 h-full w-0.5", i < at ? "bg-emerald-600" : "bg-slate-200")} />}
                <span aria-hidden className={cn("absolute left-0 top-2.5 size-4 rounded-full border-2 transition-colors", i <= at ? "border-emerald-600 bg-emerald-600" : "border-slate-300 bg-white")} />
                <button
                  type="button"
                  aria-current={i === at ? "step" : undefined}
                  onClick={() => {
                    setIndex(i);
                    setPlaying(false);
                  }}
                  className={cn("flex w-full flex-wrap items-baseline justify-between gap-x-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600", i === at && "bg-emerald-50")}
                >
                  <span className="text-[12px] font-medium text-[var(--m-text-primary)]">{s.what}</span>
                  <span className="text-[11px] text-[var(--m-text-tertiary)]">{s.when}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="bg-slate-50 p-4 sm:p-6">
        <PanelTitle>Neha&apos;s WhatsApp</PanelTitle>
        <WhatsAppChat messages={messages} className="h-[420px]" />
      </div>
    </DemoFrame>
  );
}
