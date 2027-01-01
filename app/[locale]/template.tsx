import type { ReactNode } from "react";

/** Mounted again on every move between the home page and the tools. */
export default function Template({ children }: { children: ReactNode }) {
    return <div className="h-full animate-page">{children}</div>;
}
