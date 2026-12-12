"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip, CLINIC, DemoFrame, PanelTitle, PrimaryButton, WhatsAppChat, type ChatMessage } from "./kit";

const DOCTORS = [
  { id: "meera", name: "Dr. Meera Kulkarni", dept: "General medicine", leave: null, taken: ["Tomorrow 10:15 AM", "Tomorrow 10:45 AM", "Friday 10:00 AM"] },
  { id: "sameer", name: "Dr. Sameer Joshi", dept: "General medicine", leave: "Thursday", taken: ["Tomorrow 10:00 AM", "Friday 11:00 AM"] },
  { id: "arjun", name: "Dr. Arjun Rao", dept: "Dental", leave: null, taken: ["Tomorrow 10:30 AM", "Thursday 10:15 AM"] },
  { id: "nisha", name: "Dr. Nisha Shah", dept: "Child care", leave: null, taken: ["Tomorrow 10:00 AM", "Tomorrow 10:15 AM", "Friday 10:30 AM"] },
];
const DEPTS = [...new Set(DOCTORS.map((d) => d.dept))];
const DAYS = ["Tomorrow", "Thursday", "Friday"];
const SLOTS = ["10:00 AM", "10:15 AM", "10:30 AM", "10:45 AM", "11:00 AM", "11:15 AM"];

export default function AppointmentBookingDemo() {
  const [dept, setDept] = useState(DEPTS[0]);
  const [doctorId, setDoctorId] = useState("meera");
  const [day, setDay] = useState(DAYS[0]);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [booked, setBooked] = useState(false);

  const doctor = DOCTORS.find((d) => d.id === doctorId) ?? DOCTORS[0];
  const patient = name.trim() || "Neha Deshmukh";
  const token = slot ? SLOTS.indexOf(slot) + 1 : 0;
  const isTaken = (s: string) => doctor.taken.includes(`${day} ${s}`);
  const listed = SLOTS.filter((s) => isTaken(s) || (booked && s === slot));

  const pickDoctor = (id: string) => {
    setDoctorId(id);
    if (DOCTORS.find((d) => d.id === id)?.leave === day) setDay(DAYS[0]);
    setSlot(null);
  };
  const reset = () => {
    setDept(DEPTS[0]);
    setDoctorId("meera");
    setDay(DAYS[0]);
    setSlot(null);
    setName("");
    setBooked(false);
  };

  const messages: ChatMessage[] = booked
    ? [
        {
          id: "confirm",
          from: "clinic",
          time: "Just now",
          text: `Hello ${patient},\n\nYour appointment at ${CLINIC} has been booked and confirmed.\n\nClinic queue no.: ${token}\nDoctor: ${doctor.name}\nDate: ${day}\nTime: ${slot}\n\nPlease show your queue number at the reception when you arrive.`,
        },
        { id: "queue", from: "clinic", time: "Just now", text: `Follow the live queue for ${doctor.name} here. The page shows the number being seen now and how many patients are ahead of you.` },
      ]
    : [];

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[1.15fr_1fr]">
      <div className="border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle>Your booking page</PanelTitle>
        {booked ? (
          <div className="grid min-h-80 place-items-center rounded-xl bg-emerald-50 p-6 text-center" role="status">
            <div>
              <span className="mx-auto grid size-11 place-items-center rounded-full bg-emerald-600">
                <Check className="size-5 text-[#ffffff]" aria-hidden />
              </span>
              <p className="mt-3 text-base font-semibold text-[var(--m-text-heading)]">Appointment booked</p>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--m-text-secondary)]">
                {doctor.name}
                <br />
                {day}, {slot}
              </p>
              <p className="mt-4 text-[11px] text-[var(--m-text-tertiary)]">Queue number</p>
              <p className="text-3xl font-bold text-emerald-700">{token}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Group label="Department">
              {DEPTS.map((d) => (
                <Chip
                  key={d}
                  active={d === dept}
                  onClick={() => {
                    setDept(d);
                    pickDoctor((DOCTORS.find((x) => x.dept === d) ?? DOCTORS[0]).id);
                  }}
                >
                  {d}
                </Chip>
              ))}
            </Group>
            <Group label="Doctor">
              {DOCTORS.filter((d) => d.dept === dept).map((d) => (
                <Chip key={d.id} active={d.id === doctorId} onClick={() => pickDoctor(d.id)}>
                  {d.name}
                </Chip>
              ))}
            </Group>
            <Group label="Day" note={doctor.leave ? `${doctor.name} is on leave on ${doctor.leave}, so that day is closed.` : undefined}>
              {DAYS.map((d) => (
                <Chip
                  key={d}
                  active={d === day}
                  disabled={doctor.leave === d}
                  onClick={() => {
                    setDay(d);
                    setSlot(null);
                  }}
                >
                  {d}
                </Chip>
              ))}
            </Group>
            <Group label="Time" grid>
              {SLOTS.map((s) => (
                <Chip key={s} active={s === slot} disabled={isTaken(s)} onClick={() => setSlot(s)} className="px-1 text-center">
                  {s}
                </Chip>
              ))}
            </Group>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="flex-1 text-[11px] font-medium text-[var(--m-text-tertiary)]">
                Patient name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  placeholder="Neha Deshmukh"
                  autoComplete="off"
                  className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-base text-[var(--m-text-primary)] outline-none placeholder:text-slate-400 focus:border-emerald-600 sm:text-[12px]"
                />
              </label>
              <PrimaryButton onClick={() => setBooked(true)} disabled={!slot} className="h-9">
                {slot ? "Book appointment" : "Pick a time"}
              </PrimaryButton>
            </div>
          </div>
        )}
      </div>

      <div className="bg-slate-50 p-4 sm:p-6">
        <PanelTitle>The patient&apos;s WhatsApp</PanelTitle>
        <WhatsAppChat messages={messages} empty="Book an appointment and the confirmation arrives here." className="h-64" />
        <div className="mt-4">
          <PanelTitle>Your appointment list</PanelTitle>
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white text-[12px]">
            {listed.map((s) => {
              const isNew = booked && s === slot;
              return (
                <li key={s} className={cn("flex items-center gap-3 px-3 py-2", isNew && "bg-emerald-50")}>
                  <span className="w-16 shrink-0 tabular-nums text-[var(--m-text-tertiary)]">{s}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-[var(--m-text-primary)]">{isNew ? patient : "Booked patient"}</span>
                  {isNew && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-[#ffffff]">New</span>}
                </li>
              );
            })}
            {listed.length === 0 && <li className="px-3 py-2 text-[var(--m-text-tertiary)]">No bookings yet</li>}
          </ul>
        </div>
      </div>
    </DemoFrame>
  );
}

function Group({ label, note, grid, children }: { label: string; note?: string; grid?: boolean; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[11px] font-medium text-[var(--m-text-tertiary)]">{label}</legend>
      <div className={grid ? "grid grid-cols-3 gap-2" : "flex flex-wrap gap-2"}>{children}</div>
      {note && <p className="mt-1.5 text-[11px] text-[var(--m-text-tertiary)]">{note}</p>}
    </fieldset>
  );
}
