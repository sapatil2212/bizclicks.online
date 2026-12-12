"use client";

import { useEffect, useRef, useState } from "react";
import { CLINIC, DemoFrame, PanelTitle, WhatsAppChat, type ChatMessage } from "./kit";

const FIELDS = ["Request", "Patient", "Doctor", "Day", "Time", "Status"] as const;
type Learned = Partial<Record<(typeof FIELDS)[number], string>>;
interface Reply {
  say: string;
  next: string;
}
interface Turn {
  bot: string;
  note?: string;
  learned?: Learned;
  replies: Reply[];
}

const TURNS: Record<string, Turn> = {
  start: {
    bot: `Hello! This is ${CLINIC}. How can I help you today?`,
    replies: [
      { say: "I want to book for tomorrow", next: "book" },
      { say: "What are your timings?", next: "timings" },
      { say: "Kal subah appointment milega?", next: "hinglish" },
      { say: "I need to talk to someone", next: "person" },
    ],
  },
  book: {
    bot: "Sure. May I have the patient's name and age, and which doctor you would like to see?\n\n1. Dr. Meera Kulkarni (General medicine)\n2. Dr. Arjun Rao (Dental)",
    learned: { Request: "Book a visit", Day: "Tomorrow" },
    replies: [
      { say: "Neha Deshmukh, 32. Dr. Meera", next: "slots" },
      { say: "Neha Deshmukh, 32. The dentist", next: "slotsDental" },
    ],
  },
  slots: {
    bot: "Dr. Meera Kulkarni is free tomorrow at:\n\n1. 10:30 AM\n2. 11:15 AM\n3. 5:00 PM\n\nWhich time suits you?",
    learned: { Patient: "Neha Deshmukh, 32", Doctor: "Dr. Meera Kulkarni" },
    replies: [
      { say: "5 pm", next: "confirm5" },
      { say: "The first one", next: "confirm1030" },
    ],
  },
  slotsDental: {
    bot: "Dr. Arjun Rao is free tomorrow at:\n\n1. 10:30 AM\n2. 12:00 PM\n3. 5:00 PM\n\nWhich time suits you?",
    learned: { Patient: "Neha Deshmukh, 32", Doctor: "Dr. Arjun Rao" },
    replies: [
      { say: "5 pm", next: "confirm5" },
      { say: "The first one", next: "confirm1030" },
    ],
  },
  confirm5: {
    bot: "That is tomorrow at 5:00 PM for Neha. Shall I book it?",
    learned: { Time: "5:00 PM" },
    replies: [
      { say: "Yes, please", next: "done" },
      { say: "Make it 10:30 instead", next: "confirm1030" },
    ],
  },
  confirm1030: {
    bot: "That is tomorrow at 10:30 AM for Neha. Shall I book it?",
    learned: { Time: "10:30 AM" },
    replies: [
      { say: "Yes, please", next: "done" },
      { say: "Evening is better", next: "confirm5" },
    ],
  },
  done: {
    bot: "Your appointment is booked. Please show your queue number at the reception when you arrive.\n\nYou can reply here any time to change the booking.",
    learned: { Status: "Booked" },
    replies: [],
  },
  timings: {
    bot: "We are open Monday to Saturday, 10 AM to 1 PM and 5 PM to 8 PM. We are closed on Sunday.\n\nWould you like to book a visit?",
    learned: { Request: "Clinic timings" },
    replies: [
      { say: "Yes, tomorrow", next: "book" },
      { say: "I need to talk to someone", next: "person" },
    ],
  },
  hinglish: {
    bot: "Haan ji. Kal subah Dr. Meera Kulkarni ke paas 10:30 aur 11:15 baje time khaali hai. Aapko kaunsa time theek rahega?",
    learned: { Request: "Book a visit", Doctor: "Dr. Meera Kulkarni", Day: "Tomorrow" },
    replies: [{ say: "Saade das baje", next: "hinglishName" }],
  },
  hinglishName: {
    bot: "Theek hai, 10:30 baje. Patient ka naam aur umar bata dijiye?",
    learned: { Time: "10:30 AM" },
    replies: [{ say: "Neha Deshmukh, 32", next: "hinglishDone" }],
  },
  hinglishDone: {
    bot: "Aapki appointment book ho gayi hai. Kal milte hain!",
    learned: { Patient: "Neha Deshmukh, 32", Status: "Booked" },
    replies: [],
  },
  person: {
    bot: "Of course. I have told our front desk, and someone will reply to you here.",
    note: "Chat passed to reception. Staff notified.",
    learned: { Request: "Talk to staff", Status: "With your team" },
    replies: [],
  },
};

const FIRST: ChatMessage = { id: "m0", from: "clinic", text: TURNS.start.bot };
const replyClass =
  "rounded-full border border-emerald-600 bg-white px-3 py-1.5 text-[12px] font-medium text-emerald-800 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600";

export default function AiReceptionistDemo() {
  const [messages, setMessages] = useState<ChatMessage[]>([FIRST]);
  const [turn, setTurn] = useState("start");
  const [typing, setTyping] = useState(false);
  const [learned, setLearned] = useState<Learned>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => stop, []);

  const say = (reply: Reply) => {
    const next = TURNS[reply.next];
    const sent: ChatMessage[] = [...messages, { id: `m${messages.length}`, from: "patient", text: reply.say }];
    setMessages(sent);
    setTyping(true);
    timer.current = setTimeout(() => {
      const answered: ChatMessage[] = [...sent, { id: `m${sent.length}`, from: "clinic", text: next.bot }];
      if (next.note) answered.push({ id: `m${answered.length}`, from: "note", text: next.note });
      setMessages(answered);
      setLearned((l) => ({ ...l, ...next.learned }));
      setTurn(reply.next);
      setTyping(false);
    }, 1100);
  };
  const reset = () => {
    stop();
    setMessages([FIRST]);
    setTurn("start");
    setTyping(false);
    setLearned({});
  };

  const replies = TURNS[turn].replies;

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[1.3fr_1fr]">
      <div className="border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle>Chat with the clinic</PanelTitle>
        <WhatsAppChat messages={messages} typing={typing} className="h-80">
          <div className="flex min-h-[100px] flex-wrap content-start gap-2 border-t border-slate-200 bg-white p-3">
            {typing && <p className="text-[11px] text-[var(--m-text-tertiary)]">The receptionist is replying…</p>}
            {!typing &&
              replies.map((r) => (
                <button key={r.say} type="button" onClick={() => say(r)} className={replyClass}>
                  {r.say}
                </button>
              ))}
            {!typing && replies.length === 0 && (
              <button type="button" onClick={reset} className={replyClass}>
                Try another conversation
              </button>
            )}
          </div>
        </WhatsAppChat>
      </div>
      <div className="bg-slate-50 p-4 sm:p-6">
        <PanelTitle>What the receptionist understood</PanelTitle>
        <dl className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white text-[12px]" aria-live="polite">
          {FIELDS.map((f) => (
            <div key={f} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <dt className="text-[var(--m-text-tertiary)]">{f}</dt>
              <dd key={learned[f] ?? ""} className={learned[f] ? "text-right font-semibold text-emerald-700 duration-300 animate-in fade-in motion-reduce:animate-none" : "text-slate-400"}>
                {learned[f] ?? "Not known yet"}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[11px] leading-relaxed text-[var(--m-text-tertiary)]">It asks only for what is missing, so patients never answer the same question twice.</p>
      </div>
    </DemoFrame>
  );
}
