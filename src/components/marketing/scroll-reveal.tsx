"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  /** Delay before the animation starts once element enters viewport (ms) */
  delay?: number;
  /** How much of the element must be visible before triggering (0–1) */
  threshold?: number;
}

/**
 * Wraps children in a blur-fade-up reveal that fires once when the element
 * scrolls into view. Uses IntersectionObserver — no layout shift, no JS on
 * the server, respects prefers-reduced-motion.
 */
export function ScrollReveal({
  children,
  className,
  delay = 0,
  threshold = 0.12,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Immediately visible if reduced motion is requested
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return (
    <div
      ref={ref}
      className={cn("will-change-[opacity,transform,filter]", className)}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0px)" : "translateY(28px)",
        filter: visible ? "blur(0px)" : "blur(6px)",
        transition: visible
          ? `opacity 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms,
             transform 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms,
             filter 0.6s cubic-bezier(0.22,1,0.36,1) ${delay}ms`
          : "none",
      }}
    >
      {children}
    </div>
  );
}
