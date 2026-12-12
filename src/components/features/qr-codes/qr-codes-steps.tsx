import { GUTTER } from "@/components/features/clinic/clinic-sections";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    title: "Connect your booking link, Google page or socials",
    text: "Paste your booking URL or add social handles. The QR code is ready in seconds with no design work.",
  },
  {
    title: "Download and print the standee",
    text: "Export a print-ready PNG or SVG at any resolution. Place it on your counter, invoice, visiting card or signboard.",
  },
  {
    title: "Customers scan and act",
    text: "One scan opens the booking page, the Google review form, or all your social profiles — without an app or account.",
  },
];

export function QrCodesSteps() {
  return (
    <section className={cn("bg-white py-16 lg:py-20", GUTTER)}>
      <div className="mx-auto max-w-[1120px]">
        <h2 className="text-balance text-2xl font-bold tracking-tight text-[var(--m-text-heading)] sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t-2 border-emerald-600 pt-4">
              <p className="text-[15px] font-semibold text-[var(--m-text-heading)]">
                {i + 1}. {s.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
