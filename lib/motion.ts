// lib/motion.ts
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

export const prefersLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Lets the browser animate between the page before and after `update`.
 * `name` is set on <html> meanwhile, so the styles can tell which change it is.
 */
export function withTransition(name: "theme" | "list", update: () => void) {
    if (!document.startViewTransition || prefersLessMotion() || document.hidden) {
        update();
        return;
    }
    const root = document.documentElement;
    root.dataset.transition = name;
    document
        .startViewTransition(() => flushSync(update))
        .finished.catch(() => {})
        .finally(() => {
            if (root.dataset.transition === name) delete root.dataset.transition;
        });
}

/** Moves to a new number instead of jumping to it. */
export function useCountUp(target: number | null, duration = 450): number | null {
    const [shown, setShown] = useState(target);
    const current = useRef(target);
    useEffect(() => {
        const from = current.current;
        let frame = 0;
        let start: number | null = null;
        const step = (now: number) => {
            start ??= now;
            const time = target === null || from === null || prefersLessMotion() ? 1 : Math.min(1, (now - start) / duration);
            current.current = target === null || time === 1 ? target : from! + (target - from!) * (1 - (1 - time) ** 3);
            setShown(current.current);
            if (time < 1) frame = requestAnimationFrame(step);
        };
        if (from !== target) frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [target, duration]);
    return shown;
}
