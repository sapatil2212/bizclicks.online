"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, Menu, X, type LucideIcon } from "lucide-react";
import { FEATURES } from "@/components/features/feature-nav";
import { INDUSTRIES, INDUSTRIES_BASE, industryHref } from "@/components/industries/industry-nav";
import { createClient } from "@/lib/supabase/client";
import { useMarketingTheme } from "@/components/marketing/marketing-theme-provider";
import { OfferBanner } from "./offer-banner";
import { usePublicSettings } from "@/lib/cms/use-public-settings";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { name: "Home", href: "/" },
  { name: "AI Automation", href: "/ai-automation" },
  { name: "Pricing", href: "/pricing" },
];

interface NavGroup {
  name: string;
  /** Page listing everything in the group. */
  allHref: string;
  allLabel: string;
  links: { name: string; desc: string; href: string; icon: LucideIcon }[];
}

/** The two dropdowns in the bar, and the two folding lists in the phone menu. */
const NAV_GROUPS: NavGroup[] = [
  { name: "Features", allHref: "/features", allLabel: "See all features", links: FEATURES },
  {
    name: "Industries",
    allHref: INDUSTRIES_BASE,
    allLabel: "See all industries",
    links: INDUSTRIES.map((i) => ({ name: i.name, desc: i.desc, href: industryHref(i.slug), icon: i.icon })),
  },
];

/** Desktop dropdowns: open on hover or click, one at a time; close on Escape or an outside click. */
function NavMenus({ linkCls }: { linkCls: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpenedAt = useRef(-1000);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const enter = (name: string, at: number) => {
    if (timer.current) clearTimeout(timer.current);
    // A real mouse click always hovers first; remember when hover opened the menu so the
    // click that follows does not immediately toggle it shut again.
    if (open !== name) hoverOpenedAt.current = at;
    setOpen(name);
  };
  const toggle = (name: string, at: number) => {
    if (at - hoverOpenedAt.current < 500) return;
    setOpen((v) => (v === name ? null : name));
  };
  const leave = () => {
    timer.current = setTimeout(() => setOpen(null), 150);
  };
  const close = () => setOpen(null);

  return (
    <div ref={ref} className="flex items-center gap-6">
      {NAV_GROUPS.map((group) => {
        const isOpen = open === group.name;
        const active = pathname === group.allHref || group.links.some((l) => l.href === pathname);
        return (
          <div key={group.name} onMouseEnter={(e) => enter(group.name, e.timeStamp)} onMouseLeave={leave}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-haspopup="true"
              onClick={(e) => toggle(group.name, e.timeStamp)}
              className={cn("flex items-center gap-1 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap", active || isOpen ? "text-emerald-500" : linkCls)}
            >
              {group.name} <ChevronDown className={cn("size-3.5 transition-transform duration-200", isOpen && "rotate-180")} />
            </button>
            <div
              className={cn(
                "fixed inset-x-4 top-[calc(2.5rem+var(--offer-banner-h,0px))] z-50 mx-auto max-w-[960px] pt-7 transition-all duration-200 ease-out",
                isOpen ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-1 opacity-0"
              )}
            >
              <div className="max-h-[calc(100vh-6rem)] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] shadow-2xl shadow-black/30">
                <div className="grid grid-cols-3 gap-x-1 p-2">
                  {group.links.map((l) => (
                    <Link key={l.href} href={l.href} onClick={close} aria-current={pathname === l.href ? "page" : undefined} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[var(--m-bg-tertiary)]">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-500 transition-colors group-hover:bg-emerald-600 group-hover:!text-white">
                        <l.icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className={cn("block text-[13px] font-semibold", pathname === l.href ? "text-emerald-600" : "text-[var(--m-text-heading)]")}>{l.name}</span>
                        <span className="block text-[11px] leading-snug text-[var(--m-text-tertiary)]">{l.desc}</span>
                      </span>
                    </Link>
                  ))}
                </div>
                <Link href={group.allHref} onClick={close} className="group flex items-center justify-between border-t border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)]/60 px-5 py-3 text-xs font-semibold text-[var(--m-text-heading)] hover:text-emerald-500">
                  {group.allLabel}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const MOBILE_LINKS = [
  { name: "Shared Inbox", href: "/shared-team-inbox" },
  { name: "CRM Engine", href: "/crm" },
  { name: "Analytics Dashboard", href: "/analytics" },
  { name: "Enterprise Readiness", href: "/enterprise" },
  { name: "Security & Compliance", href: "/security" },
  { name: "About Us", href: "/about-us" },
];

export function GlassNavbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { resolvedTheme } = useMarketingTheme();
  const { settings } = usePublicSettings();

  const logoSrc =
    resolvedTheme === "light"
      ? settings.site_branding.logoLightUrl || "/images/logo/chatnexgen-logo-light.png"
      : settings.site_branding.logoDarkUrl || "/images/logo/chatnexgen-logo.png";

  // Track scroll position (only re-renders when crossing the threshold).
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Session check runs once on mount.
  useEffect(() => {
    let cancelled = false;
    createClient()
      .auth.getSession()
      .then(({ data: { session } }) => {
        if (!cancelled) setIsLoggedIn(!!session);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // On the home page the bar is fully transparent over the hero until the page scrolls.
  const transparent = pathname === "/" && !scrolled && !isOpen;
  const linkCls = "text-[var(--m-text-secondary)] hover:text-[var(--m-text-heading)]";
  const ctaHref = isLoggedIn ? "/dashboard" : "/signup";
  const ctaLabel = isLoggedIn ? "Dashboard" : "Start for free";

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50">
        {pathname === "/" && <OfferBanner />}
        <div
          className={cn(
            "h-16 border-b transition-colors duration-300 ease-out px-8 sm:px-20 lg:px-16 xl:px-32",
            transparent
              ? "border-transparent bg-transparent"
              : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)]"
          )}
        >
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between">
          <Link href="/" className="flex items-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt={settings.site_branding.siteName || "ChatNexGen Logo"}
              className="h-8 w-auto object-contain"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            {NAV_LINKS.slice(0, 1).map((link) => (
              <Link key={link.href} href={link.href} className={cn("text-xs font-semibold tracking-wide transition-colors whitespace-nowrap", pathname === link.href ? "text-emerald-500" : linkCls)}>
                {link.name}
              </Link>
            ))}
            <NavMenus linkCls={linkCls} />
            {NAV_LINKS.slice(1).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-xs font-semibold tracking-wide transition-colors whitespace-nowrap",
                  pathname === link.href ? "text-emerald-500" : linkCls
                )}
              >
                {link.name}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {!isLoggedIn && (
              <Link href="/login" className={cn("text-xs font-semibold transition-colors px-3 py-1.5 whitespace-nowrap", linkCls)}>
                Log in
              </Link>
            )}
            <Link
              href={ctaHref}
              className="group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#00C975] px-5 py-2.5 text-xs font-semibold !text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 ease-out hover:-translate-y-px hover:bg-[#00B368]"
            >
              {ctaLabel}
              <ArrowRight className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
            className="lg:hidden w-9 h-9 border flex items-center justify-center bg-[var(--m-bg-secondary)] border-[var(--m-border-primary)] text-[var(--m-text-secondary)] hover:text-[var(--m-text-heading)]"
          >
            {isOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
        </div>
      </header>

      {isOpen && (
        <div style={{ top: "calc(4rem + var(--offer-banner-h, 0px))" }} className="fixed inset-x-0 bottom-0 z-40 p-6 flex flex-col justify-between lg:hidden bg-[var(--m-bg-primary)] overflow-y-auto">
          <div className="space-y-6">
            <div className="flex flex-col gap-4">
              <span className="text-[10px] uppercase font-bold tracking-widest text-[var(--m-text-muted)]">
                Navigation
              </span>
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="text-sm font-bold text-[var(--m-text-primary)] hover:text-emerald-500"
                >
                  {link.name}
                </Link>
              ))}
            </div>
            <div className="divide-y divide-[var(--m-border-primary)] border-y border-[var(--m-border-primary)]">
              {NAV_GROUPS.map((group) => (
                <details key={group.name} className="group/nav">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-sm font-bold text-[var(--m-text-primary)] [&::-webkit-details-marker]:hidden">
                    {group.name}
                    <ChevronDown className="size-4 transition-transform group-open/nav:rotate-180" aria-hidden />
                  </summary>
                  <div className="grid gap-x-4 gap-y-1 pb-4 sm:grid-cols-2">
                    {group.links.map((l) => (
                      <Link key={l.href} href={l.href} onClick={() => setIsOpen(false)} className="flex items-center gap-3 rounded-lg py-2 text-[13px] font-semibold text-[var(--m-text-secondary)] hover:text-emerald-500">
                        <l.icon className="size-4 shrink-0 text-emerald-500" /> {l.name}
                      </Link>
                    ))}
                    <Link href={group.allHref} onClick={() => setIsOpen(false)} className="flex items-center gap-3 py-2 text-[13px] font-semibold text-emerald-500">
                      <ArrowRight className="size-4 shrink-0" /> {group.allLabel}
                    </Link>
                  </div>
                </details>
              ))}
            </div>
            <div className="flex flex-col gap-3">
              <span className="text-[10px] uppercase font-bold tracking-widest text-[var(--m-text-muted)]">
                Solutions
              </span>
              <div className="grid grid-cols-2 gap-3">
                {MOBILE_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    className="text-xs font-semibold text-[var(--m-text-secondary)] hover:text-emerald-500"
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 mt-8">
            {!isLoggedIn && (
              <Link href="/login" onClick={() => setIsOpen(false)} className="w-full text-center text-xs font-bold py-3 border border-[var(--m-border-primary)] bg-[var(--m-bg-tertiary)] text-[var(--m-text-primary)]">
                Log in
              </Link>
            )}
            <Link
              href={ctaHref}
              onClick={() => setIsOpen(false)}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#00C975] py-3 text-xs font-semibold !text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 ease-out hover:bg-[#00B368]"
            >
              {ctaLabel}
              <ArrowRight className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
