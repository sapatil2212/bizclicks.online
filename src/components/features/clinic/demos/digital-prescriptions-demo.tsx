"use client";

import { useState } from "react";
import { CheckCircle2, FileText, QrCode, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip, DemoFrame, PanelTitle, PrimaryButton } from "./kit";

const COLOURS = [
  { name: "Teal", hex: "#0f766e" },
  { name: "Blue", hex: "#1d4ed8" },
  { name: "Maroon", hex: "#9f1239" },
  { name: "Purple", hex: "#6d28d9" },
];
const MEDICINES = [
  { name: "Paracetamol 650 mg", dose: "1-0-1", note: "After food", days: "3 days" },
  { name: "Cetirizine 10 mg", dose: "0-0-1", note: "At night", days: "5 days" },
];
const DEFAULT_NAME = "Sunrise Clinic";

export default function DigitalPrescriptionsDemo() {
  const [name, setName] = useState(DEFAULT_NAME);
  const [colour, setColour] = useState(COLOURS[0].hex);
  const [style, setStyle] = useState<"classic" | "minimal">("classic");
  const [stamp, setStamp] = useState(true);
  const [sent, setSent] = useState(false);
  const [scanned, setScanned] = useState(false);

  const clinic = name.trim() || DEFAULT_NAME;
  const reset = () => {
    setName(DEFAULT_NAME);
    setColour(COLOURS[0].hex);
    setStyle("classic");
    setStamp(true);
    setSent(false);
    setScanned(false);
  };

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[0.85fr_1.15fr]">
      <div className="space-y-5 border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <label className="block text-[13px] font-semibold text-[var(--m-text-heading)]">
          Clinic name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
            autoComplete="off"
            placeholder="Your clinic's name"
            className="mt-2 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-base font-normal text-[var(--m-text-primary)] outline-none placeholder:text-slate-400 focus:border-emerald-600 sm:text-[12px]"
          />
        </label>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-[var(--m-text-heading)]">Colour</legend>
          <div className="flex gap-2.5">
            {COLOURS.map((c) => (
              <button
                key={c.hex}
                type="button"
                aria-label={c.name}
                aria-pressed={colour === c.hex}
                onClick={() => setColour(c.hex)}
                className={cn("size-9 rounded-full border-2 border-white outline-2 outline-offset-1 transition-all", colour === c.hex ? "outline-slate-700" : "outline-transparent hover:outline-slate-300")}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-[var(--m-text-heading)]">Header style</legend>
          <div className="flex gap-2">
            <Chip active={style === "classic"} onClick={() => setStyle("classic")}>Classic</Chip>
            <Chip active={style === "minimal"} onClick={() => setStyle("minimal")}>Minimal</Chip>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-[var(--m-text-heading)]">Clinic stamp</legend>
          <div className="flex gap-2">
            <Chip active={stamp} onClick={() => setStamp(true)}>Show</Chip>
            <Chip active={!stamp} onClick={() => setStamp(false)}>Hide</Chip>
          </div>
        </fieldset>

        <div className="space-y-3 border-t border-slate-200 pt-5">
          <PrimaryButton onClick={() => setSent(true)} disabled={sent} className="w-full py-2.5">
            <Send className="size-3.5" aria-hidden /> {sent ? "Sent to Neha's WhatsApp" : "Sign and send on WhatsApp"}
          </PrimaryButton>
          <div aria-live="polite">
            {sent && (
              <div className="rounded-xl bg-[#efeae2] p-3 duration-300 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
                <div className="max-w-[95%] rounded-lg bg-[#ffffff] p-2">
                  <div className="flex items-center gap-2 rounded-md bg-[#f0f2f5] p-2">
                    <FileText className="size-6 shrink-0 text-rose-600" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium text-[#111b21]">Prescription.pdf</span>
                      <span className="block truncate text-[10px] text-[#667781]">{clinic}</span>
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12px] leading-snug text-[#111b21]">Hello Neha, your consultation with Dr. Meera Kulkarni has been completed. Please find your prescription attached.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-slate-100 p-4 sm:p-6">
        <PanelTitle>Live preview</PanelTitle>
        <article aria-label="Sample prescription" className="relative mx-auto w-full max-w-[460px] bg-[#ffffff] p-5 text-[11px] text-[#1f2937] shadow-md sm:p-7">
          <header className={cn("transition-colors", style === "classic" ? "-mx-5 -mt-5 px-5 py-4 sm:-mx-7 sm:-mt-7 sm:px-7" : "border-b-2 pb-3")} style={style === "classic" ? { backgroundColor: colour } : { borderColor: colour }}>
            <div className="flex items-center justify-between gap-3" style={{ color: style === "classic" ? "#ffffff" : colour }}>
              <div className="min-w-0">
                <p className="break-words text-[17px] font-bold leading-tight">{clinic}</p>
                <p className="mt-0.5 text-[10px] opacity-90">FC Road, Pune. 020 5555 0100</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold">Dr. Meera Kulkarni</p>
                <p className="text-[10px] opacity-90">MBBS, MD</p>
              </div>
            </div>
          </header>

          <div className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[10px] text-[#4b5563]">
            <span><b className="text-[#1f2937]">Neha Deshmukh</b>, 32, Female</span>
            <span>RX-00128</span>
          </div>
          <p className="mt-3"><b style={{ color: colour }}>Diagnosis:</b> Viral upper respiratory infection</p>
          <table className="mt-3 w-full border-collapse text-left">
            <thead>
              <tr style={{ backgroundColor: `${colour}1a`, color: colour }}>
                {["Medicine", "Dose", "When", "For"].map((h) => <th key={h} scope="col" className="px-2 py-1.5 text-[10px] font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {MEDICINES.map((m) => (
                <tr key={m.name} className="border-b border-[#e5e7eb]">
                  <td className="px-2 py-1.5 font-medium">{m.name}</td>
                  <td className="px-2 py-1.5 tabular-nums">{m.dose}</td>
                  <td className="px-2 py-1.5">{m.note}</td>
                  <td className="px-2 py-1.5">{m.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3"><b style={{ color: colour }}>Advice:</b> Rest and plenty of water. Follow-up after 5 days.</p>

          <footer className="mt-8 flex items-end justify-between gap-3">
            <button
              type="button"
              onClick={() => setScanned((s) => !s)}
              aria-expanded={scanned}
              className="group flex items-center gap-2 rounded-md text-left focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <span className="grid size-12 place-items-center rounded-md border border-[#d1d5db] transition-colors group-hover:border-emerald-600">
                <QrCode className="size-9" aria-hidden />
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 underline underline-offset-2">{scanned ? "Close" : "Scan to verify"}</span>
            </button>
            <div className="relative text-center">
              {stamp && (
                <span aria-hidden className="absolute -left-12 -top-6 grid size-14 -rotate-12 place-items-center rounded-full border-2 border-double p-1 text-[7px] font-bold leading-tight opacity-60" style={{ borderColor: colour, color: colour }}>
                  CLINIC STAMP
                </span>
              )}
              <p className="text-[20px] leading-none text-[#1e3a8a]" style={{ fontFamily: "'Segoe Script','Brush Script MT',cursive" }}>M. Kulkarni</p>
              <p className="mt-1 border-t border-[#9ca3af] pt-0.5 text-[9px] text-[#4b5563]">Doctor&apos;s signature</p>
            </div>
          </footer>

          <div aria-live="polite">
            {scanned && (
              <div className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-3 duration-300 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-emerald-800">
                  <CheckCircle2 className="size-4" aria-hidden /> Genuine prescription
                </p>
                <p className="mt-1 leading-relaxed text-[#374151]">RX-00128, issued by {clinic}. Doctor: Dr. Meera Kulkarni. Patient: N. D.</p>
                <p className="mt-1 text-[10px] text-[#4b5563]">Medicines and diagnosis are not shown.</p>
              </div>
            )}
          </div>
        </article>
      </div>
    </DemoFrame>
  );
}
