"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";

/** Runs the demos inside only while they can be seen. */
export function Live({ children, ...props }: ComponentProps<"div">) {
    const ref = useRef<HTMLDivElement>(null);
    const [live, setLive] = useState(false);
    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting), { threshold: 0.35 });
        observer.observe(ref.current!);
        return () => observer.disconnect();
    }, []);
    return (
        <div ref={ref} data-live={live} {...props}>
            {children}
        </div>
    );
}
