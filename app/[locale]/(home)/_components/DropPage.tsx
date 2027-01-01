"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { usePwa } from "@/app/[locale]/_components/PwaProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { Brackets, HudButton } from "@/components/hud";
import { openAnyText } from "@/lib/code/pending";
import { codeMessages } from "@/lib/i18n/code";
import { homeMessages } from "@/lib/i18n/home";
import { imageMessages } from "@/lib/i18n/image";
import { getTransferFiles } from "@/lib/image/clipboard";
import { ACCEPT, type IncomingFile, isArchive, isImage, readTransfer, toIncoming } from "@/lib/image/import";
import { SAMPLES } from "@/lib/image/samples";
import { imageStore } from "@/lib/image/store";
import { cn } from "@/lib/utils";
import { ClipboardPaste, ImagePlay, Loader2, MonitorDown, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import {
    createContext,
    type DragEvent,
    type ReactNode,
    useContext,
    useEffect,
    useEffectEvent,
    useRef,
    useState,
} from "react";
import { toast } from "react-toastify";
import { useAddFiles } from "../../(tools)/image-tools/_hooks/useAddFiles";

interface DropPageValue {
    dragging: boolean;
    choose: () => void;
    paste: () => void;
    /** Opens a few photos of ours in the editor. */
    trySamples: () => Promise<void>;
}

const DropPageContext = createContext<DropPageValue | null>(null);
const useDropPage = () => useContext(DropPageContext)!;

/** The whole page takes images and code, and opens the tool for them. */
export function DropPage({ children }: { children: ReactNode }) {
    const { locale } = useAppProvider();
    const router = useRouter();
    const code = useText(codeMessages);
    const { add, addSamples } = useAddFiles();
    const input = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const depth = useRef(0);

    const openText = (text: string, fileName?: string) => {
        if (text.trim() === "") return;
        router.push(`/${locale}${openAnyText(text.replace(/\r\n?/g, "\n"), fileName)}`);
    };
    const openFiles = async (incoming: IncomingFile[]) => {
        const first = incoming[0]?.file;
        if (!first) return;
        if (incoming.some(({ file }) => isImage(file.name, file.type) || isArchive(file))) {
            router.push(`/${locale}/image-tools`);
            await add(incoming);
        } else {
            openText(await first.text(), first.name);
        }
    };

    const onPaste = useEffectEvent((e: ClipboardEvent) => {
        if (e.target instanceof Element && e.target.closest("input, textarea")) return;
        const files = getTransferFiles(e.clipboardData);
        if (files.length > 0) void openFiles(toIncoming(files));
        else openText(e.clipboardData?.getData("text/plain") ?? "");
    });
    useEffect(() => {
        const listener = (e: ClipboardEvent) => onPaste(e);
        window.addEventListener("paste", listener);
        return () => window.removeEventListener("paste", listener);
    }, []);

    const paste = () =>
        void navigator.clipboard.readText().then(openText, () => toast.info(code.clipboardBlocked));
    const trySamples = async () => {
        await addSamples(SAMPLES.slice(0, 3));
        if (imageStore.get().entries.length > 0) router.push(`/${locale}/image-tools`);
    };
    const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");

    return (
        <DropPageContext value={{ dragging, choose: () => input.current?.click(), paste, trySamples }}>
            <div
                className="h-full overflow-y-auto scroll-smooth"
                onDragEnter={(e) => {
                    if (!hasFiles(e)) return;
                    e.preventDefault();
                    depth.current++;
                    setDragging(true);
                }}
                onDragOver={(e) => hasFiles(e) && e.preventDefault()}
                onDragLeave={(e) => {
                    if (!hasFiles(e)) return;
                    depth.current = Math.max(0, depth.current - 1);
                    if (depth.current === 0) setDragging(false);
                }}
                onDrop={(e) => {
                    if (!hasFiles(e)) return;
                    e.preventDefault();
                    depth.current = 0;
                    setDragging(false);
                    void readTransfer(e.dataTransfer).then(openFiles);
                }}
            >
                {children}
            </div>
            <input
                ref={input}
                type="file"
                multiple
                accept={ACCEPT}
                aria-label={useText(homeMessages).choose}
                className="hidden"
                onChange={(e) => {
                    const files = toIncoming(e.target.files ?? []);
                    e.target.value = "";
                    void openFiles(files);
                }}
            />
        </DropPageContext>
    );
}

/** For those who want to look around before opening their own files. */
export function SampleButton() {
    const t = useText(homeMessages);
    const { trySamples } = useDropPage();
    const [loading, setLoading] = useState(false);
    const Icon = loading ? Loader2 : ImagePlay;
    return (
        <button
            type="button"
            disabled={loading}
            onClick={() => {
                setLoading(true);
                void trySamples().finally(() => setLoading(false));
            }}
            className="label inline-flex items-center gap-2 py-1 font-semibold text-acc-tx transition-colors hover:text-tx"
        >
            <Icon className={cn("size-4", loading && "animate-spin")} />
            {t.trySamples}
        </button>
    );
}

/** A dashed frame that lights up while files are over the page. */
export function DropFrame({ children, className }: { children: ReactNode; className?: string }) {
    const { dragging } = useDropPage();
    return (
        <div
            className={cn(
                "relative rounded-md border border-dashed transition-colors",
                dragging ? "border-acc bg-[color-mix(in_oklab,var(--acc)_8%,var(--panel))]" : "border-line-3 bg-panel/90",
                className,
            )}
        >
            <Brackets size={12} offset={7} className={dragging ? "animate-breathe" : undefined} />
            {children}
        </div>
    );
}

export function DropTitle({ children }: { children: ReactNode }) {
    const { dragging } = useDropPage();
    const t = useText(imageMessages);
    return dragging ? t.dropHere : children;
}

export function ChooseButton() {
    const t = useText(homeMessages);
    const { choose } = useDropPage();
    return (
        <HudButton kind="primary" size="lg" icon={Plus} onClick={choose} className="lg:h-11 lg:px-6">
            {t.choose}
        </HudButton>
    );
}

export function PasteCard() {
    const t = useText(homeMessages);
    const { paste } = useDropPage();
    return (
        <button
            type="button"
            onClick={paste}
            className="flex w-full items-center gap-3 rounded-md border border-line-2 bg-card px-3.5 py-2 text-left transition-colors hover:border-line-3"
        >
            <ClipboardPaste className="size-4 shrink-0 text-tx-2" />
            <span className="min-w-0 flex-1">
                <span className="block text-[0.8125rem] font-medium">{t.orPaste}</span>
                <span className="block text-[0.6875rem] text-tx-3">{t.orPasteHint}</span>
            </span>
            <span className="label hidden h-5 shrink-0 items-center rounded-sm border border-line-3 px-2 text-[0.5625rem] text-tx-3 lg:flex">Ctrl V</span>
        </button>
    );
}

export function PasteButton() {
    const t = useText(homeMessages);
    const { paste } = useDropPage();
    return (
        <HudButton size="lg" icon={ClipboardPaste} onClick={paste} className="lg:h-11 lg:px-6">
            {t.pasteCode}
        </HudButton>
    );
}

export function InstallButton() {
    const t = useText(homeMessages);
    const { canInstall, isInstalled, promptInstall } = usePwa();
    // Where the browser can't be asked, the note next to it says what to do.
    if (!canInstall && !isInstalled) return null;
    return (
        <HudButton kind="primary" size="lg" icon={MonitorDown} disabled={isInstalled} onClick={() => void promptInstall()}>
            {isInstalled ? t.installed : t.installApp}
        </HudButton>
    );
}
