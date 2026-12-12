"use client";

import { useState } from "react";
import { AlertTriangle, EyeOff, FileText, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip, DemoFrame, PanelTitle } from "./kit";

interface Patient {
  code: string;
  name: string;
  age: number;
  gender: "Female" | "Male";
  phone: string;
  blood: string;
  allergies: string | null;
  conditions: string | null;
  visits: { date: string; doctor: string; status: "Completed" | "Upcoming" | "No-show"; diagnosis?: string; rx?: string }[];
}

const PATIENTS: Patient[] = [
  {
    code: "P-000128", name: "Neha Deshmukh", age: 32, gender: "Female", phone: "98•••• 4410", blood: "B+", allergies: "Amoxicillin", conditions: "Migraine",
    visits: [
      { date: "Next Monday", doctor: "Dr. Meera Kulkarni", status: "Upcoming" },
      { date: "14 Nov", doctor: "Dr. Meera Kulkarni", status: "Completed", diagnosis: "Viral upper respiratory infection", rx: "RX-00128" },
      { date: "02 Aug", doctor: "Dr. Arjun Rao", status: "Completed", diagnosis: "Dental check-up", rx: "RX-00071" },
    ],
  },
  {
    code: "P-000117", name: "Imran Khan", age: 45, gender: "Male", phone: "99•••• 2087", blood: "O+", allergies: null, conditions: "High blood pressure",
    visits: [
      { date: "10 Nov", doctor: "Dr. Meera Kulkarni", status: "Completed", diagnosis: "Blood pressure review", rx: "RX-00119" },
      { date: "11 Oct", doctor: "Dr. Meera Kulkarni", status: "No-show" },
    ],
  },
  {
    code: "P-000103", name: "Kavita Shinde", age: 28, gender: "Female", phone: "97•••• 6653", blood: "A+", allergies: "Dust, penicillin", conditions: null,
    visits: [{ date: "06 Nov", doctor: "Dr. Sameer Joshi", status: "Completed", diagnosis: "Allergic rhinitis", rx: "RX-00112" }],
  },
  {
    code: "P-000096", name: "Rohan More", age: 9, gender: "Male", phone: "90•••• 1142", blood: "AB+", allergies: null, conditions: null,
    visits: [{ date: "29 Oct", doctor: "Dr. Nisha Shah", status: "Completed", diagnosis: "Routine child check-up", rx: "RX-00104" }],
  },
];

const STATUS: Record<Patient["visits"][number]["status"], string> = {
  Completed: "bg-emerald-50 text-emerald-800",
  Upcoming: "bg-sky-50 text-sky-800",
  "No-show": "bg-rose-50 text-rose-700",
};

export default function PatientRecordsDemo() {
  const [q, setQ] = useState("");
  const [allergyOnly, setAllergyOnly] = useState(false);
  const [code, setCode] = useState(PATIENTS[0].code);
  const [role, setRole] = useState<"doctor" | "reception">("doctor");

  const s = q.trim().toLowerCase();
  const list = PATIENTS.filter((p) => (!allergyOnly || p.allergies) && (!s || p.name.toLowerCase().includes(s) || p.code.toLowerCase().includes(s)));
  const p = list.find((x) => x.code === code) ?? list[0] ?? null;
  const doctor = role === "doctor";

  return (
    <DemoFrame
      onReset={() => {
        setQ("");
        setAllergyOnly(false);
        setCode(PATIENTS[0].code);
        setRole("doctor");
      }}
      className="lg:grid-cols-[0.8fr_1.2fr]"
    >
      <div className="border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle>Patients</PanelTitle>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={40}
            placeholder="Name or patient ID"
            aria-label="Search patients"
            autoComplete="off"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-base text-[var(--m-text-primary)] outline-none placeholder:text-slate-400 focus:border-emerald-600 sm:text-[12px]"
          />
        </div>
        <div className="mt-2 flex gap-2">
          <Chip active={!allergyOnly} onClick={() => setAllergyOnly(false)}>All patients</Chip>
          <Chip active={allergyOnly} onClick={() => setAllergyOnly(true)}>With allergies</Chip>
        </div>
        <ul className="mt-3 space-y-1">
          {list.map((x) => (
            <li key={x.code}>
              <button
                type="button"
                aria-pressed={x.code === p?.code}
                onClick={() => setCode(x.code)}
                className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600", x.code === p?.code ? "bg-emerald-50" : "hover:bg-slate-50")}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-[var(--m-text-primary)]">{x.name}</span>
                  <span className="block text-[11px] text-[var(--m-text-tertiary)]">{x.code}</span>
                </span>
                {doctor && x.allergies && <AlertTriangle className="size-4 shrink-0 text-rose-600" aria-label="Has allergies" />}
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="px-3 py-6 text-center text-[12px] text-[var(--m-text-tertiary)]">No patient found. Try &quot;Neha&quot; or &quot;P-000117&quot;.</li>}
        </ul>
      </div>

      <div className="bg-slate-50 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-[var(--m-text-tertiary)]">Logged in as</span>
          <Chip active={doctor} onClick={() => setRole("doctor")}>Doctor</Chip>
          <Chip active={!doctor} onClick={() => setRole("reception")}>Reception</Chip>
        </div>
        {p ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-base font-semibold text-[var(--m-text-heading)]">{p.name}</p>
              <p className="text-[12px] text-[var(--m-text-tertiary)]">{p.code}, {p.gender}, {p.age} years, {p.phone}</p>
              {doctor ? (
                <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-200 pt-3 text-[12px]">
                  <Fact label="Blood group" value={p.blood} />
                  <Fact label="Allergies" value={p.allergies ?? "None recorded"} danger={Boolean(p.allergies)} />
                  <Fact label="Conditions" value={p.conditions ?? "None recorded"} />
                </dl>
              ) : (
                <p className="mt-4 flex items-center gap-2 border-t border-slate-200 pt-3 text-[12px] text-[var(--m-text-tertiary)]">
                  <EyeOff className="size-4 shrink-0" aria-hidden /> Blood group, allergies and conditions are hidden from reception.
                </p>
              )}
            </div>
            <div>
              <PanelTitle>Visits</PanelTitle>
              <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {p.visits.map((v) => (
                  <li key={v.date} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[12px] font-medium text-[var(--m-text-primary)]">{v.date}, {v.doctor}</p>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold", STATUS[v.status])}>{v.status}</span>
                    </div>
                    {doctor && v.diagnosis && (
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--m-text-secondary)]">
                        {v.diagnosis}
                        {v.rx && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            <FileText className="size-3.5" aria-hidden /> {v.rx}
                          </span>
                        )}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-[12px] text-[var(--m-text-tertiary)]">Select a patient to see their record.</p>
        )}
      </div>
    </DemoFrame>
  );
}

function Fact({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] text-[var(--m-text-tertiary)]">{label}</dt>
      <dd className={cn("font-semibold", danger ? "text-rose-700" : "text-[var(--m-text-primary)]")}>{value}</dd>
    </div>
  );
}
