import { ico } from "@lib/icon";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { LuArrowUp } from "react-icons/lu";

const SHOW_AFTER = 300;
const MIN_SCROLLABLE = 200;

type Scroller = Element | Window;

const scrollTopOf = (target: Scroller) =>
  target instanceof Window ? window.scrollY : target.scrollTop;

const resolveTarget = (eventTarget: EventTarget | null): Scroller | null => {
  if (eventTarget === document || eventTarget === window || eventTarget === document.documentElement || eventTarget === document.body) {
    return window;
  }
  if (!(eventTarget instanceof HTMLElement)) return null;
  if (eventTarget.scrollHeight - eventTarget.clientHeight < MIN_SCROLLABLE) return null;
  if (eventTarget.closest("[role='dialog'], select, [data-scroll-top-ignore]")) return null;
  return eventTarget;
};

export const ScrollToTop = () => {
  const [visible, setVisible] = useState(false);
  const targetRef = useRef<Scroller | null>(null);

  useEffect(() => {
    let frame = 0;

    const onScroll = (event: Event) => {
      const target = resolveTarget(event.target);
      if (!target) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const top = scrollTopOf(target);
        if (top > SHOW_AFTER) {
          targetRef.current = target;
          setVisible(true);
        } else if (targetRef.current === target || targetRef.current === null) {
          targetRef.current = null;
          setVisible(false);
        }
      });
    };

    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, []);

  const scrollUp = () => {
    const target = targetRef.current ?? window;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label="Наверх"
          onClick={scrollUp}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
          style={{ bottom: "max(1rem, calc(env(safe-area-inset-bottom) + 1rem))" }}
          className="btn btn-secondary btn-sm fixed left-1/2 z-40 -translate-x-1/2 shadow-md"
        >
          <LuArrowUp {...ico} />
          Наверх
        </motion.button>
      )}
    </AnimatePresence>
  );
};
