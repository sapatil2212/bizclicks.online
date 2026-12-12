"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FAQ_CATEGORIES, FAQ_ITEMS } from "./faq-data";

function FAQItem({
  q,
  a,
  category,
  defaultOpen = false,
}: {
  q: string;
  a: string;
  category: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const reduced = useReducedMotion();

  return (
    <div className="border-b border-[var(--m-border-primary)] last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-4 py-4 sm:py-5 text-left text-sm sm:text-[15px] font-bold text-[var(--m-text-heading)] hover:text-emerald-700 transition-colors"
      >
        <span className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5">
          <span>{q}</span>
          <span className="w-fit rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            {category}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "mt-0.5 size-4 shrink-0 text-slate-600 transition-transform duration-200",
            open && "rotate-180 text-emerald-700"
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <p className="pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface FAQProps {
  items?: readonly { q: string; a: string; category: string }[];
  /** "All" first, then the categories in display order. */
  categories?: readonly string[];
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  searchPlaceholder?: string;
  searchLabel?: string;
}

/** Searchable FAQ with category tabs. Defaults to the WhatsApp Broadcast questions. */
export function BroadcastingFAQ({
  items = FAQ_ITEMS,
  categories = FAQ_CATEGORIES,
  eyebrow = "Answers & Compliance Details",
  title = "Frequently Asked Questions",
  subtitle = "Everything you need to know about official WhatsApp broadcasting, messaging tiers, template approvals, and Meta fees.",
  searchPlaceholder = "Search questions (e.g. tier, ban, pricing, CSV, schedule)...",
  searchLabel = "Search WhatsApp broadcasting FAQs",
}: FAQProps = {}) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");

  const isSearching = search.trim().length > 0;

  const filteredItems = items.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      q === "" ||
      item.q.toLowerCase().includes(q) ||
      item.a.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <section
      id="faq"
      className="bg-[var(--m-bg-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            {eyebrow}
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            {title}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            {subtitle}
          </p>
        </div>

        {/* Search & Category Filter Controls */}
        <div className="max-w-3xl mx-auto mb-6 space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 size-4 text-slate-600" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchLabel}
              className="w-full rounded-xl border border-[var(--m-input-border)] bg-[var(--m-input-bg)] pl-11 pr-10 py-3 text-sm text-[var(--m-text-primary)] placeholder:text-slate-500 shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear FAQ search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-600 hover:text-[var(--m-text-heading)]"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="FAQ categories"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all",
                    active
                      ? "border-emerald-700 bg-emerald-700 text-[#ffffff] shadow-xs hover:bg-emerald-800"
                      : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)] hover:border-emerald-600/40"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Accordion List */}
        <div
          role="tabpanel"
          className="max-w-3xl mx-auto rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-6 sm:px-8 shadow-xs"
        >
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-bold text-[var(--m-text-heading)]">
                No matching questions found
              </p>
              <p className="text-xs text-slate-600">
                Try clearing your search or switching back to &ldquo;All&rdquo; categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All");
                }}
                className="mt-2 inline-flex items-center rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-[#ffffff] hover:bg-emerald-800 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredItems.map((item, idx) => (
              <FAQItem
                key={`${item.q}-${isSearching ? "search" : "browse"}`}
                q={item.q}
                a={item.a}
                category={item.category}
                defaultOpen={isSearching || (idx === 0 && activeCategory === "All")}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
