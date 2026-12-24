"use client";

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type ReactNode,
} from "react";
import { toast } from "react-toastify";
import type { Locale } from "@/lib/i18n";
import { shellMessages } from "@/lib/i18n/shell";
import { useText } from "./useText";

interface BeforeInstallPromptEvent extends Event {
    readonly platforms: string[];
    readonly userChoice: Promise<{
        outcome: "accepted" | "dismissed";
        platform: string;
    }>;
    prompt(): Promise<void>;
}

interface NavigatorWithStandalone extends Navigator {
    standalone?: boolean;
}

interface PwaContextType {
    isOnline: boolean;
    isInstalled: boolean;
    isIos: boolean;
    canInstall: boolean;
    updateAvailable: boolean;
    promptInstall: () => Promise<void>;
    applyUpdate: () => void;
}

const PwaContext = createContext<PwaContextType | undefined>(undefined);

const noopSubscribe = () => () => {};

function subscribeOnline(listener: () => void) {
    window.addEventListener("online", listener);
    window.addEventListener("offline", listener);
    return () => {
        window.removeEventListener("online", listener);
        window.removeEventListener("offline", listener);
    };
}

function getOnlineSnapshot() {
    return navigator.onLine;
}

function getOnlineServerSnapshot() {
    return true;
}

function subscribeStandalone(listener: () => void) {
    const media = window.matchMedia("(display-mode: standalone)");
    media.addEventListener("change", listener);
    window.addEventListener("appinstalled", listener);
    return () => {
        media.removeEventListener("change", listener);
        window.removeEventListener("appinstalled", listener);
    };
}

function getStandaloneSnapshot() {
    return (
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((navigator as NavigatorWithStandalone).standalone)
    );
}

function getStandaloneServerSnapshot() {
    return false;
}

function getIosSnapshot() {
    const ua = navigator.userAgent;
    return (
        /iPad|iPhone|iPod/.test(ua) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );
}

function getIosServerSnapshot() {
    return false;
}

const WARM_DELAY_MS = 5000;

export function PwaProvider({ children, locale }: { children: ReactNode; locale: Locale }) {
    const t = useText(shellMessages);

    const isOnline = useSyncExternalStore(
        subscribeOnline,
        getOnlineSnapshot,
        getOnlineServerSnapshot,
    );
    const isInstalled = useSyncExternalStore(
        subscribeStandalone,
        getStandaloneSnapshot,
        getStandaloneServerSnapshot,
    );
    const isIos = useSyncExternalStore(
        noopSubscribe,
        getIosSnapshot,
        getIosServerSnapshot,
    );

    const [deferredPrompt, setDeferredPrompt] =
        useState<BeforeInstallPromptEvent | null>(null);
    const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(
        null,
    );
    const notifiedWorkerRef = useRef<ServiceWorker | null>(null);

    const applyUpdate = useCallback(() => {
        if (!waitingWorker) return;
        waitingWorker.postMessage({ type: "SKIP_WAITING" });
    }, [waitingWorker]);

    useEffect(() => {
        if (!waitingWorker || notifiedWorkerRef.current === waitingWorker) {
            return;
        }
        notifiedWorkerRef.current = waitingWorker;

        toast.info(
            <div className="flex items-center justify-between gap-3">
                <span className="text-sm">{t.updateAvailable}</span>
                <button
                    type="button"
                    onClick={() => {
                        waitingWorker.postMessage({ type: "SKIP_WAITING" });
                        toast.dismiss("pwa-update");
                    }}
                    className="label shrink-0 bg-act px-2.5 py-1 text-on-act"
                >
                    {t.updateAction}
                </button>
            </div>,
            {
                toastId: "pwa-update",
                autoClose: false,
                closeOnClick: false,
            },
        );
    }, [waitingWorker, t.updateAvailable, t.updateAction]);

    useEffect(() => {
        const onBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e as BeforeInstallPromptEvent);
        };

        const onAppInstalled = () => {
            setDeferredPrompt(null);
        };

        window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
        window.addEventListener("appinstalled", onAppInstalled);

        return () => {
            window.removeEventListener(
                "beforeinstallprompt",
                onBeforeInstallPrompt,
            );
            window.removeEventListener("appinstalled", onAppInstalled);
        };
    }, []);

    useEffect(() => {
        if (!("serviceWorker" in navigator)) return;

        // The very first worker also takes control of the page. Reloading then
        // would throw away files the user has just added.
        const isUpdate = Boolean(navigator.serviceWorker.controller);
        let refreshing = false;
        const onControllerChange = () => {
            if (refreshing || !isUpdate) return;
            refreshing = true;
            window.location.reload();
        };

        navigator.serviceWorker.addEventListener(
            "controllerchange",
            onControllerChange,
        );

        const swUrl =
            process.env.NODE_ENV === "development" ? "/sw.js?dev=1" : "/sw.js";

        navigator.serviceWorker
            .register(swUrl, { scope: "/" })
            .then((registration) => {
                if (registration.waiting) {
                    setWaitingWorker(registration.waiting);
                }

                registration.addEventListener("updatefound", () => {
                    const installing = registration.installing;
                    if (!installing) return;

                    installing.addEventListener("statechange", () => {
                        if (
                            installing.state === "installed" &&
                            navigator.serviceWorker.controller
                        ) {
                            setWaitingWorker(installing);
                        }
                    });
                });
            })
            .catch((err) => {
                console.error("[pwa] Service worker registration failed:", err);
            });

        return () => {
            navigator.serviceWorker.removeEventListener(
                "controllerchange",
                onControllerChange,
            );
        };
    }, []);

    // Once the page has settled, save the whole app for offline use.
    useEffect(() => {
        if (!("serviceWorker" in navigator)) return;
        const { connection } = navigator as { connection?: { saveData?: boolean } };
        if (connection?.saveData) return;
        const timer = setTimeout(() => {
            void navigator.serviceWorker.ready.then(({ active }) => active?.postMessage({ type: "WARM", locale }));
        }, WARM_DELAY_MS);
        return () => clearTimeout(timer);
    }, [locale]);

    const promptInstall = useCallback(async () => {
        if (deferredPrompt) {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice.outcome === "accepted") {
                setDeferredPrompt(null);
            }
            return;
        }

        if (isIos && !isInstalled) {
            toast.info(t.installIosHint, {
                toastId: "pwa-ios-install",
                autoClose: 6000,
            });
        }
    }, [deferredPrompt, isIos, isInstalled, t.installIosHint]);

    const canInstall =
        !isInstalled && (deferredPrompt !== null || isIos);

    return (
        <PwaContext.Provider
            value={{
                isOnline,
                isInstalled,
                isIos,
                canInstall,
                updateAvailable: waitingWorker !== null,
                promptInstall,
                applyUpdate,
            }}
        >
            {children}
        </PwaContext.Provider>
    );
}

export function usePwa() {
    const context = useContext(PwaContext);
    if (!context) {
        throw new Error("usePwa must be used within a PwaProvider");
    }
    return context;
}
