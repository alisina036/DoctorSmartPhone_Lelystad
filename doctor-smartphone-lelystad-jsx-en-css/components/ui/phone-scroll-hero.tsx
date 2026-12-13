"use client";

import * as React from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";

/* ── types ───────────────────────────────────────────────────── */

export interface PhoneScrollHeroProps {
  /** Headline block: above the phone on small screens, left of it from `md`. */
  titleComponent: React.ReactNode;
  /** Rendered inside the phone screen. */
  children?: React.ReactNode;
  /**
   * Vertical travel while scrolling, as a share of the phone's height: it starts this
   * much below its resting place and ends this much above it. Default `4`.
   */
  lift?: number;
  /** Backward tilt of the phone at the start of the scroll, in deg. Default `34`. */
  tilt?: number;
  className?: string;
}

/* ── helpers ─────────────────────────────────────────────────── */

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/** `false` on the server and during hydration, `true` afterwards. */
const useMounted = () =>
  React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/** Height of the sticky site header: at this `top` the page is not scrolled yet. */
const HEADER_HEIGHT = 80;

/* ── pieces ──────────────────────────────────────────────────── */

/** Device chassis. Every surface is a theme token, so the frame follows light/dark;
 *  only the camera island is a fixed colour. */
function PhoneFrame({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative mx-auto w-[13rem] md:w-[15.5rem]">
      {/* side buttons */}
      <span aria-hidden className="absolute -left-[2px] top-[16%] h-7 w-[3px] rounded-l-sm bg-muted-foreground/30" />
      <span aria-hidden className="absolute -left-[2px] top-[24%] h-11 w-[3px] rounded-l-sm bg-muted-foreground/30" />
      <span aria-hidden className="absolute -right-[2px] top-[22%] h-14 w-[3px] rounded-r-sm bg-muted-foreground/30" />
      <div className="aspect-[9/19.5] rounded-[2.5rem] border border-border bg-muted p-[0.35rem] shadow-[0_10px_20px_rgba(0,0,0,0.18),0_40px_60px_-20px_rgba(0,0,0,0.35)]">
        <div className="relative h-full w-full overflow-hidden rounded-[2.2rem] bg-background ring-1 ring-inset ring-border/70">
          {/* Camera island: a hole in the glass, black in both themes. */}
          <div aria-hidden className="absolute left-1/2 top-2 z-10 h-[1.1rem] w-[4.25rem] -translate-x-1/2 rounded-full bg-black" />
          {children}
        </div>
      </div>
    </div>
  );
}

/* ── component ───────────────────────────────────────────────── */

/**
 * A split hero whose phone mockup starts tilted back on the X axis, and quickly
 * straightens and moves up as the visitor starts scrolling.
 *
 * Honours `prefers-reduced-motion`: the phone renders flat and static, and no
 * scroll listener is attached.
 */
export function PhoneScrollHero({
  titleComponent,
  children,
  lift = 4,
  tilt = 34,
  className,
}: PhoneScrollHeroProps) {
  const prefersReducedMotion = useReducedMotion();
  // The server cannot know the motion preference, so apply it only after hydration.
  const mounted = useMounted();
  const still = mounted && Boolean(prefersReducedMotion);
  const sectionRef = React.useRef<HTMLElement>(null);
  const phoneRef = React.useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);

  useIsomorphicLayoutEffect(() => {
    if (prefersReducedMotion) return;
    const el = sectionRef.current;
    const phone = phoneRef.current; // not transformed itself, so it gives the resting position
    if (!el || !phone) return;
    const win = el.ownerDocument.defaultView ?? window;
    let raf = 0;
    // 0 at the top of the page. Flat (1) after a short scroll, while the phone is still
    // fully in view: on wide screens after 22% of the viewport, on narrow screens (phone
    // below the text) once the phone has moved up into the upper part of the screen.
    const update = () => {
      raf = 0;
      const top = el.getBoundingClientRect().top;
      const phoneOffset = phone.getBoundingClientRect().top - top;
      const distance = Math.max(win.innerHeight * 0.22, HEADER_HEIGHT + phoneOffset - win.innerHeight * 0.35);
      const p = Math.min(1, Math.max(0, (HEADER_HEIGHT - top) / distance));
      progress.set(1 - (1 - p) ** 2); // ease-out: most of the straightening happens early
    };
    const onScroll = () => {
      if (!raf) raf = win.requestAnimationFrame(update);
    };
    update();
    win.addEventListener("scroll", onScroll, { passive: true });
    win.addEventListener("resize", onScroll);
    return () => {
      win.removeEventListener("scroll", onScroll);
      win.removeEventListener("resize", onScroll);
      if (raf) win.cancelAnimationFrame(raf);
    };
  }, [prefersReducedMotion, progress]);

  const rotateX = useTransform(progress, [0, 1], [tilt, 0]);
  const scale = useTransform(progress, [0, 1], [0.9, 1]);
  const titleY = useTransform(progress, [0, 1], [0, -24]);
  const phoneY = useTransform(progress, [0, 1], [`${lift}%`, `-${lift}%`]);

  return (
    <section
      ref={sectionRef}
      aria-label="Introductie"
      className={cn("relative flex w-full items-center overflow-hidden px-4 py-10 md:px-8 md:py-14", className)}
    >
      {/* Mobile: title above the phone. From md: title left, phone right, each in its own column. */}
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 md:grid-cols-2 md:gap-8">
        <motion.div style={{ y: still ? 0 : titleY }} className="text-center md:text-left">
          {titleComponent}
        </motion.div>

        {/* Perspective on the phone's own column, so the tilt stays symmetrical. */}
        <div ref={phoneRef} style={{ perspective: "1100px" }}>
          <motion.div style={{ y: still ? 0 : phoneY, rotateX: still ? 0 : rotateX, scale: still ? 1 : scale }}>
            <PhoneFrame>{children}</PhoneFrame>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default PhoneScrollHero;
