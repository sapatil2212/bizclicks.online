import { ChevronDown } from "lucide-react";
import { GUTTER } from "@/components/features/clinic/clinic-sections";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "Do customers need an app to scan the QR code?",
    a: "No. Any phone camera scans it and opens the page in the browser. Nothing to install.",
  },
  {
    q: "Can I use my own logo and colours on the QR code?",
    a: "Yes. Upload your logo and pick an accent colour. The QR code embeds your logo in the centre and uses your colour for the standee.",
  },
  {
    q: "What file formats can I download?",
    a: "PNG at 300 dpi for digital use and printing, and SVG for scalable print at any size — banner, card, sticker or poster.",
  },
  {
    q: "Can I change where the QR code points after printing?",
    a: "Yes. Update the destination URL from your dashboard. The printed QR code and the standee stay the same; only the destination changes.",
  },
  {
    q: "How many QR codes can I create?",
    a: "As many as you need. Create a separate code for each counter, branch, campaign or event and track them individually.",
  },
  {
    q: "Can I see how many times each code was scanned?",
    a: "Yes. The analytics tab shows scans per day for every QR code and, for social QR codes, which platform customers opened most.",
  },
  {
    q: "Does the booking QR code show real-time availability?",
    a: "Yes. It links to your booking page, which always shows only the free slots that exist right now for each doctor or service.",
  },
  {
    q: "Can I put the QR code on WhatsApp messages?",
    a: "Yes. Download the PNG and attach it to any WhatsApp message or broadcast. Customers scan it from their screen the same way they would from print.",
  },
];

export function QrCodesFaq() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <section className={cn("bg-emerald-50/60 py-16 lg:py-20", GUTTER)}>
      {/* eslint-disable-next-line react/no-danger */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto grid max-w-[1120px] gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <h2 className="text-balance text-2xl font-bold tracking-tight text-[var(--m-text-heading)] sm:text-3xl">
          Common questions
        </h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {FAQS.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-[var(--m-text-heading)] transition-colors hover:text-emerald-700 [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="pb-5 pr-8 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
