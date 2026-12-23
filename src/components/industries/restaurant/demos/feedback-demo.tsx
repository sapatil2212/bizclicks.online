"use client";

import { useState } from "react";
import { Lock, Star } from "lucide-react";
import { DemoFrame, PanelTitle } from "@/components/features/clinic/demos/kit";
import { cn } from "@/lib/utils";
import { GuestPhone, RESTAURANT } from "../sample";

interface Review { id: number; name: string; rating: number; food: number; service: number; comment: string; when: string }

const START: Review[] = [
  { id: 1, name: "Arjun", rating: 5, food: 5, service: 4, comment: "Biryani was excellent, quick service.", when: "Today" },
  { id: 2, name: "Sana", rating: 3, food: 4, service: 2, comment: "Food good, waited long for the bill.", when: "Yesterday" },
  { id: 3, name: "Kabir", rating: 4, food: 4, service: 5, comment: "", when: "Yesterday" },
];
const COMMENTS = ["Loved the food!", "Great service", "Food was cold", "Took too long"];

export default function FeedbackDemo() {
  const [rating, setRating] = useState(0);
  const [food, setFood] = useState(0);
  const [service, setService] = useState(0);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState<number | null>(null);
  const [reviews, setReviews] = useState(START);

  const submit = () => {
    if (!rating) return;
    setReviews((r) => [{ id: Date.now(), name: "Meera", rating, food: food || rating, service: service || rating, comment, when: "Just now" }, ...r]);
    setSent(rating);
  };
  const reset = () => { setRating(0); setFood(0); setService(0); setComment(""); setSent(null); setReviews(START); };
  const avg = Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10;

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]">
      <div className="border-b border-slate-200 bg-slate-50 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle>Guest&apos;s phone after the meal</PanelTitle>
        <GuestPhone title={RESTAURANT} subtitle="How was your meal, Meera?">
          {sent === null ? (
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
              <Stars label="Overall" value={rating} onChange={setRating} big />
              <Stars label="Food" value={food} onChange={setFood} />
              <Stars label="Service" value={service} onChange={setService} />
              <div className="flex flex-wrap gap-1.5">
                {COMMENTS.map((c) => (
                  <button key={c} type="button" aria-pressed={comment === c} onClick={() => setComment(comment === c ? "" : c)} className={cn("rounded-full border px-2.5 py-1 text-[11px] transition-colors", comment === c ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-[#475569] hover:border-emerald-400")}>
                    {c}
                  </button>
                ))}
              </div>
              <button type="button" disabled={!rating} onClick={submit} className="mt-auto w-full rounded-xl bg-emerald-600 py-2.5 text-[12px] font-semibold !text-white disabled:opacity-40">
                {rating ? "Send feedback" : "Choose a rating"}
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-5 text-center duration-300 animate-in fade-in motion-reduce:animate-none" aria-live="polite">
              <p className="text-[15px] font-bold text-[#0f172a]">Thank you, Meera!</p>
              {sent >= 4 ? (
                <>
                  <p className="mt-1.5 text-[12px] leading-snug text-[#475569]">Glad you enjoyed it. Would you share it on Google? It helps us a lot.</p>
                  <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-4 py-2.5 text-[12px] font-semibold text-[#ffffff]">
                    <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden /> Review us on Google
                  </span>
                </>
              ) : (
                <p className="mt-1.5 text-[12px] leading-snug text-[#475569]">Sorry it wasn&apos;t perfect. The manager will read this and make it right.</p>
              )}
            </div>
          )}
        </GuestPhone>
      </div>

      <div className="p-4 sm:p-6">
        <PanelTitle aside={<span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--m-text-heading)]"><Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />{avg} average</span>}>Feedback &amp; Reviews</PanelTitle>
        {sent !== null && (
          <p className={cn("mb-3 flex items-start gap-2 rounded-lg px-3 py-2 text-[11px] leading-snug duration-300 animate-in fade-in motion-reduce:animate-none", sent >= 4 ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900")}>
            {sent >= 4 ? <Star className="mt-px size-3.5 shrink-0" aria-hidden /> : <Lock className="mt-px size-3.5 shrink-0" aria-hidden />}
            {sent >= 4 ? "4 or 5 stars: Meera was shown your Google review link." : "Below 4 stars: the feedback stays private, so you can fix it before it reaches Google."}
          </p>
        )}
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
          {reviews.map((r) => (
            <li key={r.id} className={cn("px-3.5 py-3", r.when === "Just now" && "bg-emerald-50/50 duration-500 animate-in fade-in slide-in-from-top-1 motion-reduce:animate-none")}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--m-text-heading)]">{r.name}</span>
                <span className="text-[11px] text-[var(--m-text-tertiary)]">{r.when}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-[var(--m-text-tertiary)]">
                <StarRow n={r.rating} />
                <span>Food {r.food}/5</span>
                <span>Service {r.service}/5</span>
              </div>
              {r.comment && <p className="mt-1 text-[12px] text-[var(--m-text-secondary)]">&ldquo;{r.comment}&rdquo;</p>}
            </li>
          ))}
        </ul>
      </div>
    </DemoFrame>
  );
}

function Stars({ label, value, onChange, big }: { label: string; value: number; onChange: (n: number) => void; big?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={cn("text-[#0f172a]", big ? "text-[13px] font-semibold" : "text-[12px]")}>{label}</span>
      <span className="flex gap-0.5" role="radiogroup" aria-label={`${label} rating`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="p-0.5">
            <Star className={cn(big ? "size-6" : "size-4", n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
          </button>
        ))}
      </span>
    </div>
  );
}

function StarRow({ n }: { n: number }) {
  return (
    <span className="flex" aria-label={`${n} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-3", i <= n ? "fill-amber-400 text-amber-400" : "text-slate-300")} aria-hidden />)}
    </span>
  );
}
