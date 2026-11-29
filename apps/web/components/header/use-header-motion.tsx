"use client";

import {
  animate,
  type AnimationPlaybackControls,
  type MotionStyle,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import React from "react";

import { useMediaQuery } from "@/hooks/use-media-query";
import { usePathname } from "@/i18n/navigation";

// Match with --spacing-header variable at tailwind global.css, --spacing(15)
const HEADER_HEIGHT = 60;
// --container-7xl
const CONTAINER_7XL = 1280;
const ANIMATION_STEP = [0, 0.25, 0.5, 0.75, 1];

/** Share of the landing height the user scrolls before the header snaps. */
const SNAP_THRESHOLD = 0.1;
/** Seconds the snap scroll takes. */
const SNAP_DURATION = 0.8;
/** Seconds the button-driven toggle takes outside home. */
const TOGGLE_DURATION = 1;
/** Scroll idle time (ms) after which a half-way header settles back. */
const SETTLE_DELAY = 150;
/** Input quiet time (ms) required before a finished snap hands scroll back. */
const INPUT_IDLE = 120;

const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

interface Snap {
  cancel: () => void;
}

/**
 * Header state machine.
 *
 * - **Home**: the header starts expanded as the landing page and its motion is
 *   tied to the scroll position over the landing spacer (`containerRef`).
 *   Crossing {@link SNAP_THRESHOLD} downward snaps the scroll to where the home
 *   content begins (collapsed); crossing it upward from the collapsed state
 *   snaps back to the top (expanded). A scroll that stops short of the
 *   threshold settles back to where it started.
 * - **Other routes**: the header stays collapsed and only the toggle button
 *   expands or collapses it.
 */
export function useHeaderMotion(
  containerRef: React.RefObject<HTMLElement | null>,
) {
  const isHome = usePathname() === "/";
  const reduceMotion = useReducedMotion();

  const [expanded, setExpanded] = React.useState(isHome);
  // Reset on route change: the home starts as the landing, others collapsed.
  const [wasHome, setWasHome] = React.useState(isHome);
  if (wasHome !== isHome) {
    setWasHome(isHome);
    setExpanded(isHome);
  }

  const { scrollY, scrollYProgress } = useScroll({
    target: containerRef,
    // Start when top hits top, end when bottom hits top
    offset: ["start start", "end start"],
  });
  // 0 = expanded, 1 = collapsed. Follows the scroll at home, animated elsewhere.
  const progress = useMotionValue(isHome ? 0 : 1);
  const motionStyles = useHeaderStyles(progress);

  const snapRef = React.useRef<Snap | null>(null);

  /**
   * Scrolls to the landing top (expand) or to the content start (collapse).
   *
   * A `settling` snap only returns a short scroll to where it started, so any
   * new scroll input interrupts it. Other snaps hold scroll input until done.
   */
  function snapTo(toExpanded: boolean, settling = false) {
    const landing = containerRef.current?.offsetHeight;
    if (!landing) return;

    snapRef.current?.cancel();
    snapRef.current = null;
    setExpanded(toExpanded);

    const from = window.scrollY;
    const to = toExpanded ? 0 : landing;
    const distance = Math.abs(to - from);
    if (distance < 1) return;

    // Assign the ref before starting: an instant animation may complete
    // synchronously inside `animate()`.
    let controls: AnimationPlaybackControls | undefined;
    const done = () => {
      if (snapRef.current === snap) snapRef.current = null;
    };
    const guard = settling
      ? yieldToScrollInput(() => {
          snap.cancel();
          done();
        })
      : holdScrollInput();
    const snap: Snap = {
      cancel: () => {
        controls?.stop();
        guard.release();
      },
    };
    snapRef.current = snap;
    controls = animate(from, to, {
      duration: reduceMotion
        ? 0
        : SNAP_DURATION * Math.max(0.3, distance / landing),
      ease: "easeInOut",
      onUpdate: (y) => window.scrollTo({ top: y, behavior: "instant" }),
      onComplete: () => guard.releaseWhenIdle(done),
    });
  }

  /** Decides whether the current home scroll position should snap. */
  const evaluate = React.useEffectEvent((settled: boolean) => {
    if (snapRef.current) return;
    const landing = containerRef.current?.offsetHeight;
    if (!landing) return;

    const y = window.scrollY;
    const threshold = landing * SNAP_THRESHOLD;

    // Already in the content (anchor link, End key, restored scroll, focus).
    if (y >= landing) {
      if (expanded) setExpanded(false);
      return;
    }

    if (expanded) {
      if (y > threshold) snapTo(false);
      else if (settled && y > 0) snapTo(true, true);
    } else {
      if (y < landing - threshold) snapTo(true);
      else if (settled) snapTo(false, true);
    }
  });

  // Arriving at home from another route: Next.js scrolls the page content
  // into view, which sits below the landing. Show the landing instead.
  const prevIsHome = React.useRef(isHome);
  React.useEffect(() => {
    const arrived = isHome && !prevIsHome.current;
    prevIsHome.current = isHome;
    if (arrived && !window.location.hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [isHome]);

  // Home: header motion follows the scroll.
  React.useEffect(() => {
    if (!isHome) return;
    progress.jump(scrollYProgress.get());
    return scrollYProgress.on("change", (v) => progress.set(v));
  }, [isHome, progress, scrollYProgress]);

  // Home: threshold snapping and settling.
  React.useEffect(() => {
    if (!isHome) return;

    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let touching = false;

    const scheduleSettle = () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        if (!touching) evaluate(true);
      }, SETTLE_DELAY);
    };
    const onTouchStart = () => {
      touching = true;
      clearTimeout(settleTimer);
    };
    const onTouchEnd = () => {
      touching = false;
      scheduleSettle();
    };

    const unsubscribe = scrollY.on("change", () => {
      evaluate(false);
      scheduleSettle();
    });
    const passive = { passive: true } as const;
    window.addEventListener("touchstart", onTouchStart, passive);
    window.addEventListener("touchend", onTouchEnd, passive);
    window.addEventListener("touchcancel", onTouchEnd, passive);

    // Initial or restored scroll position
    evaluate(true);

    return () => {
      unsubscribe();
      clearTimeout(settleTimer);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      snapRef.current?.cancel();
      snapRef.current = null;
    };
  }, [isHome, scrollY]);

  // Other routes: the button drives the motion.
  React.useEffect(() => {
    if (isHome) return;
    const controls = animate(progress, expanded ? 0 : 1, {
      duration: reduceMotion ? 0 : TOGGLE_DURATION,
      ease: "easeInOut",
    });
    return () => controls.stop();
  }, [isHome, expanded, progress, reduceMotion]);

  // Other routes: the expanded header is a full-screen overlay.
  React.useEffect(() => {
    if (isHome || !expanded) return;

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isHome, expanded]);

  return {
    motionStyles,
    isHome,
    expanded,
    /** Toggle button handler. At home it scrolls; elsewhere it overlays. */
    toggle: () => (isHome ? snapTo(!expanded) : setExpanded(!expanded)),
    /** Collapses the overlay before navigating from inside it. */
    close: () => {
      if (!isHome) setExpanded(false);
    },
  };
}

/**
 * Swallows wheel, touch and keyboard scrolling while the header snaps, so the
 * user's input cannot fight the programmatic scroll. `releaseWhenIdle` keeps
 * swallowing until input has been quiet for {@link INPUT_IDLE} ms. That absorbs
 * trackpad momentum, which would otherwise carry past the snap target and
 * trigger the opposite snap.
 */
function holdScrollInput() {
  let lastInput = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const swallow = (e: Event) => {
    lastInput = performance.now();
    if (e.cancelable) e.preventDefault();
  };
  const swallowKeys = (e: KeyboardEvent) => {
    if (SCROLL_KEYS.has(e.key) && !isEditable(e.target)) swallow(e);
  };

  const active = { passive: false } as const;
  window.addEventListener("wheel", swallow, active);
  window.addEventListener("touchmove", swallow, active);
  window.addEventListener("keydown", swallowKeys);

  const release = () => {
    clearTimeout(timer);
    window.removeEventListener("wheel", swallow);
    window.removeEventListener("touchmove", swallow);
    window.removeEventListener("keydown", swallowKeys);
  };

  const releaseWhenIdle = (onRelease: () => void) => {
    const check = () => {
      const quiet = performance.now() - lastInput;
      if (quiet >= INPUT_IDLE) {
        release();
        onRelease();
      } else {
        timer = setTimeout(check, INPUT_IDLE - quiet);
      }
    };
    check();
  };

  return { release, releaseWhenIdle };
}

/**
 * Lets scroll input through while a settling snap runs, and calls `onInput`
 * on the first wheel, touch or scroll key so the snap can step aside.
 */
function yieldToScrollInput(onInput: () => void) {
  const interrupt = (e: Event) => {
    if (e instanceof KeyboardEvent && !SCROLL_KEYS.has(e.key)) return;
    onInput();
  };

  const passive = { passive: true } as const;
  window.addEventListener("wheel", interrupt, passive);
  window.addEventListener("touchstart", interrupt, passive);
  window.addEventListener("keydown", interrupt);

  const release = () => {
    window.removeEventListener("wheel", interrupt);
    window.removeEventListener("touchstart", interrupt);
    window.removeEventListener("keydown", interrupt);
  };

  return {
    release,
    releaseWhenIdle: (onRelease: () => void) => {
      release();
      onRelease();
    },
  };
}

function isEditable(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

/** Maps header progress (0 = expanded, 1 = collapsed) to element styles. */
function useHeaderStyles(progress: MotionValue<number>) {
  // Same media query with tailwind "lg:" prefix
  const lg = useMediaQuery("(width >= 64rem)");
  // Variables for screen ratio - initialize to 0, set actual values in useLayoutEffect
  const [vh, setVh] = React.useState(0);
  const [vw, setVw] = React.useState(0);

  // initial values for title area
  const titleTop = lg ? ((100 * vh) / 15) * 6 : ((100 * vh) / 11) * 5;
  const titleHeight = lg ? ((100 * vh) / 15) * 3 : HEADER_HEIGHT;
  const titleContainerPosition = lg ? "0%" : "-50%";
  const titleFontPosition = lg ? ((100 * vw) / 16) * 2 : (100 * vw) / 12;
  const titleButtonRight = lg ? `${(100 / 16) * 4}%` : `${100 / 12}%`;
  const titleButtonAdjustment = lg ? "100%" : "0%";

  // animation output ranges
  const HEADER_HEIGHT_TO_FIXED = [
    100 * vh,
    100 * vh,
    100 * vh,
    100 * vh,
    HEADER_HEIGHT,
  ];

  const SLIDE_OUT_TO_LEFT = [0, -50 * vw, -100 * vw, -100 * vw, -100 * vw];
  const SLIDE_OUT_TO_TOP = [0, -50 * vh, -100 * vh, -100 * vh, -100 * vh];
  const SLIDE_OUT_TO_RIGHT = [0, 50 * vw, 100 * vw, 100 * vw, 100 * vw];
  const SLIDE_OUT_TO_BOTTOM = [0, 50 * vh, 100 * vh, 100 * vh, 100 * vh];
  const SLOW_SLIDE_OUT_TO_TOP = [0, 0, 0 * vh, -25 * vh, -50 * vh];
  const SLOW_SLIDE_OUT_TO_BOTTOM = [0, 0, 0 * vh, 25 * vh, 50 * vh];
  const DELAYED_SLIDE_OUT_TO_BOTTOM = [0, 0, 0, 50 * vh, 100 * vh];

  const TITLE_TOP_TO_ZERO = [titleTop, titleTop, titleTop, titleTop, 0];
  const TITLE_HEIGHT_TO_FIXED = [
    titleHeight,
    titleHeight,
    titleHeight,
    titleHeight,
    HEADER_HEIGHT,
  ];
  const TITLE_CONTAINER_POSITION_TO_ZERO = [
    titleContainerPosition,
    titleContainerPosition,
    titleContainerPosition,
    titleContainerPosition,
    "0%",
  ];
  const TITLE_CONTAINER_MAX_WIDTH = [
    100 * vw,
    100 * vw,
    100 * vw,
    100 * vw,
    CONTAINER_7XL,
  ];
  const TITLE_FONT_POSITION_TO_FIXED = [
    titleFontPosition,
    titleFontPosition,
    16,
    16,
    16,
  ];
  const TITLE_FONT_SCALE_TO_HALF = ["100%", "100%", "50%", "50%", "50%"];
  const TITLE_BUTTON_RIGHT_TO_CENTER = [
    titleButtonRight,
    titleButtonRight,
    "50%",
    "50%",
    "50%",
  ];
  const TITLE_BUTTON_POSITION_ADJUSTMENT = [
    titleButtonAdjustment,
    titleButtonAdjustment,
    "50%",
    "50%",
    "50%",
  ];
  const THEME_SWITCH_POSITION_ADJUSTMENT = [
    100 * vw,
    100 * vw,
    100 * vw,
    50 * vw,
    0,
  ];

  const motionStyles = {
    container: {
      height: useTransform(progress, ANIMATION_STEP, HEADER_HEIGHT_TO_FIXED),
    } satisfies MotionStyle,

    separator: {
      left: {
        translateX: useTransform(progress, ANIMATION_STEP, SLIDE_OUT_TO_RIGHT),
      } satisfies MotionStyle,
      top: {
        translateY: useTransform(progress, ANIMATION_STEP, SLIDE_OUT_TO_TOP),
      } satisfies MotionStyle,
      right: {
        translateX: useTransform(progress, ANIMATION_STEP, SLIDE_OUT_TO_LEFT),
      } satisfies MotionStyle,
      bottom: {
        translateY: useTransform(progress, ANIMATION_STEP, SLIDE_OUT_TO_BOTTOM),
      } satisfies MotionStyle,
      slow: {
        top: {
          translateY: useTransform(
            progress,
            ANIMATION_STEP,
            SLOW_SLIDE_OUT_TO_TOP,
          ),
        } satisfies MotionStyle,
        bottom: {
          translateY: useTransform(
            progress,
            ANIMATION_STEP,
            SLOW_SLIDE_OUT_TO_BOTTOM,
          ),
        } satisfies MotionStyle,
      },
    },

    tagline: {
      translateX: useTransform(
        progress,
        ANIMATION_STEP,
        lg ? SLIDE_OUT_TO_LEFT : SLIDE_OUT_TO_RIGHT,
      ),
      translateY: useTransform(progress, ANIMATION_STEP, SLIDE_OUT_TO_TOP),
    } satisfies MotionStyle,

    link: {
      blog: {
        translateX: useTransform(
          progress,
          ANIMATION_STEP,
          lg ? SLIDE_OUT_TO_RIGHT : SLIDE_OUT_TO_LEFT,
        ),
        translateY: useTransform(progress, ANIMATION_STEP, SLIDE_OUT_TO_TOP),
      } satisfies MotionStyle,
      playground: {
        translateX: useTransform(
          progress,
          ANIMATION_STEP,
          lg ? SLIDE_OUT_TO_LEFT : SLIDE_OUT_TO_RIGHT,
        ),
        translateY: useTransform(progress, ANIMATION_STEP, SLIDE_OUT_TO_BOTTOM),
      } satisfies MotionStyle,
    },

    title: {
      container: {
        top: useTransform(progress, ANIMATION_STEP, TITLE_TOP_TO_ZERO),
        height: useTransform(progress, ANIMATION_STEP, TITLE_HEIGHT_TO_FIXED),
        translateY: useTransform(
          progress,
          ANIMATION_STEP,
          TITLE_CONTAINER_POSITION_TO_ZERO,
        ),
      } satisfies MotionStyle,
      width: {
        maxWidth: useTransform(
          progress,
          ANIMATION_STEP,
          TITLE_CONTAINER_MAX_WIDTH,
        ),
      } satisfies MotionStyle,
      font: {
        left: useTransform(
          progress,
          ANIMATION_STEP,
          TITLE_FONT_POSITION_TO_FIXED,
        ),
        scale: useTransform(progress, ANIMATION_STEP, TITLE_FONT_SCALE_TO_HALF),
      } satisfies MotionStyle,
      button: {
        right: useTransform(
          progress,
          ANIMATION_STEP,
          TITLE_BUTTON_RIGHT_TO_CENTER,
        ),
        translateX: useTransform(
          progress,
          ANIMATION_STEP,
          TITLE_BUTTON_POSITION_ADJUSTMENT,
        ),
      } satisfies MotionStyle,
    },

    indicator: {
      translateY: useTransform(
        progress,
        ANIMATION_STEP,
        DELAYED_SLIDE_OUT_TO_BOTTOM,
      ),
    } satisfies MotionStyle,

    theme_switch: {
      translateX: useTransform(
        progress,
        ANIMATION_STEP,
        THEME_SWITCH_POSITION_ADJUSTMENT,
      ),
    } satisfies MotionStyle,
  };

  const handleResize = React.useEffectEvent(() => {
    // Match with css syntax, divide by 100
    setVh(window.innerHeight / 100);
    setVw(window.innerWidth / 100);
  });

  // Use useLayoutEffect to set dimensions before paint, preventing CLS
  React.useLayoutEffect(() => {
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return motionStyles;
}
