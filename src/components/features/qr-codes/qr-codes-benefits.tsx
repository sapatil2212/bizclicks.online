import { Check } from "lucide-react";
import { GUTTER } from "@/components/features/clinic/clinic-sections";
import { cn } from "@/lib/utils";

const BENEFITS = [
  {
    title: "No app, no account",
    text: "Every QR code links to a web page. Customers scan with any phone camera — nothing to install.",
  },
  {
    title: "Print-ready downloads",
    text: "Export PNG at 300 dpi or vector SVG. Works on a flex banner, an A5 card or a postage stamp.",
  },
  {
    title: "Your logo in the centre",
    text: "Upload a logo and pick an accent colour. The QR code becomes part of your brand, not a generic black square.",
  },
  {
    title: "Scan analytics",
    text: "See how many times each code was scanned, on which day, and which platform customers opened most.",
  },
  {
    title: "One standee, three purposes",
    text: "Switch between booking, review and social QR codes from the same dashboard. Print once and update the destination anytime.",
  },
  {
    title: "Works with WhatsApp too",
    text: "Drop the QR image into a WhatsApp message. Customers scan from their phone screen just as easily.",
  },
];

export function QrCodesBenefits() {
  return (
    <section className={cn("bg-emerald-50/60 py-16 lg:py-20", GUTTER)}>
      <div className="mx-auto grid max-w-[1120px] gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <h2 className="text-balance text-2xl font-bold tracking-tight text-[var(--m-text-heading)] sm:text-3xl">
          What you get
        </h2>
        <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
          {BENEFITS.map((b) => (
            <li key={b.title} className="flex gap-3">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-600" aria-hidden>
                <Check className="size-3 stroke-[3] text-white" />
              </span>
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--m-text-heading)]">{b.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{b.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
