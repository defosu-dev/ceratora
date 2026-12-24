import { CodeShell } from "./_components/CodeShell";

export default function CodeToolsLayout({ children }: { children: React.ReactNode }) {
    return <CodeShell>{children}</CodeShell>;
}
