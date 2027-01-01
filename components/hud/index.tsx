"use client";

import { cn } from "@/lib/utils";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { Slot } from "@radix-ui/react-slot";
import { ChevronDown, type LucideIcon } from "lucide-react";
import {
    type ComponentProps,
    type ComponentType,
    type CSSProperties,
    type ReactNode,
    useId,
    useState,
} from "react";

/** Four corner marks around a parent with `relative`. */
export function Brackets({
    className,
    size = 7,
    offset = 3,
}: {
    className?: string;
    size?: number;
    offset?: number;
}) {
    const corner = "absolute border-current";
    const box = { width: size, height: size };
    return (
        <span
            aria-hidden
            className={cn("pointer-events-none absolute text-acc", className)}
            style={{ inset: -offset }}
        >
            <i className={cn(corner, "top-0 left-0 border-t-[1.5px] border-l-[1.5px]")} style={box} />
            <i className={cn(corner, "top-0 right-0 border-t-[1.5px] border-r-[1.5px]")} style={box} />
            <i className={cn(corner, "bottom-0 left-0 border-b-[1.5px] border-l-[1.5px]")} style={box} />
            <i className={cn(corner, "right-0 bottom-0 border-r-[1.5px] border-b-[1.5px]")} style={box} />
        </span>
    );
}

type ButtonKind = "primary" | "outline" | "dashed" | "quiet";

const BUTTON_KINDS: Record<ButtonKind, string> = {
    primary: "bg-act text-on-act [&_svg]:text-act-ic hover:brightness-110",
    outline: "border border-line-2 bg-card text-tx hover:border-line-3",
    dashed: "border border-dashed border-line-3 text-tx hover:bg-raise",
    quiet: "text-tx-2 hover:text-tx",
};

export function HudButton({
    kind = "outline",
    icon: Icon,
    size = "md",
    asChild,
    className,
    children,
    ...props
}: ComponentProps<"button"> & {
    kind?: ButtonKind;
    icon?: LucideIcon;
    size?: "sm" | "md" | "lg";
    asChild?: boolean;
}) {
    const styles = cn(
        "label relative inline-flex shrink-0 items-center justify-center gap-2 px-4 font-semibold whitespace-nowrap transition-[background,border-color,color,transform,filter] duration-120 ease-out active:scale-98",
        size === "sm" && "h-8 px-3",
        size === "md" && "h-9",
        size === "lg" && "h-10 text-xs",
        BUTTON_KINDS[kind],
        "disabled:border-line disabled:bg-raise disabled:text-tx-3 disabled:active:scale-100 disabled:[&_svg]:text-tx-3 disabled:hover:brightness-100",
        className,
    );
    if (asChild) {
        return (
            <Slot className={styles} {...props}>
                {children}
            </Slot>
        );
    }
    return (
        <button type="button" className={styles} {...props}>
            {Icon && <Icon className="size-4 shrink-0" />}
            {children}
            {kind === "primary" && !props.disabled && <Brackets />}
        </button>
    );
}

export function IconButton({
    icon: Icon,
    label,
    className,
    active,
    ...props
}: ComponentProps<"button"> & {
    icon: LucideIcon;
    label: string;
    active?: boolean;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center border border-line-2 text-tx-2 transition-[color,border-color,background-color,scale] duration-120 active:scale-94 hover:border-line-3 hover:text-tx disabled:opacity-40",
                active && "border-acc text-acc-tx",
                className,
            )}
            {...props}
        >
            <Icon className="size-4" />
        </button>
    );
}

export type Tone = "acc" | "ok" | "err" | "mute";

const TONES: Record<Tone, string> = {
    acc: "border-acc/50 bg-acc/10 text-acc-tx",
    ok: "border-ok/50 bg-ok/10 text-ok",
    err: "border-err/50 bg-err/10 text-err",
    mute: "border-line-3 bg-tx-3/10 text-tx-2",
};

export function Tag({
    tone = "mute",
    dot,
    className,
    children,
}: {
    tone?: Tone;
    dot?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <span
            className={cn(
                "label inline-flex h-5 shrink-0 items-center gap-1.5 border px-2 text-[0.625rem] whitespace-nowrap",
                TONES[tone],
                className,
            )}
        >
            {dot && (
                <i className="size-1.5 animate-node rounded-full bg-current" />
            )}
            {children}
        </span>
    );
}

export function Label({
    children,
    right,
    className,
}: {
    children: ReactNode;
    right?: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "mb-2 flex items-center justify-between gap-3",
                className,
            )}
        >
            <span className="label text-tx-3">{children}</span>
            {right}
        </div>
    );
}

export interface Option<T extends string> {
    value: T;
    label: ReactNode;
    hint?: ReactNode;
    icon?: ComponentType<{ className?: string }>;
}

/** Joined options: one of a few. */
export function Segmented<T extends string>({
    options,
    value,
    onChange,
    label,
    className,
    disabled,
}: {
    options: Option<T>[];
    value: T;
    onChange: (value: T) => void;
    label: string;
    className?: string;
    disabled?: boolean;
}) {
    const selected = options.findIndex((option) => option.value === value);
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={cn("relative flex border border-line-2", className)}
        >
            <i
                aria-hidden
                className={cn("absolute inset-y-0 left-0 bg-raise transition-transform duration-240 ease-out", selected < 0 && "hidden")}
                style={{ width: `${100 / options.length}%`, transform: `translateX(${selected * 100}%)` }}
            />
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={option.value === value}
                    disabled={disabled}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        "label relative flex h-7 min-w-0 flex-1 items-center justify-center gap-1.5 px-2 transition-colors",
                        option.value === value
                            ? "font-semibold text-tx"
                            : "text-tx-3 hover:text-tx",
                    )}
                >
                    {option.icon && <option.icon className="size-3.5 shrink-0" />}
                    <span className="truncate">{option.label}</span>
                </button>
            ))}
        </div>
    );
}

/** Separate boxed options, optionally with a second line. */
export function Choice<T extends string>({
    options,
    value,
    onChange,
    label,
    columns = 3,
    className,
}: {
    options: Option<T>[];
    value: T | null;
    onChange: (value: T) => void;
    label: string;
    columns?: number;
    className?: string;
}) {
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={cn("grid gap-1.5", className)}
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
            {options.map((option) => {
                const active = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "min-w-0 rounded-sm border px-1.5 font-mono text-[0.8125rem] transition-colors active:scale-98",
                            option.hint || option.icon ? "py-1.5" : "h-8",
                            active
                                ? "border-acc bg-raise font-medium text-tx shadow-[inset_0_0_0_0.5px_var(--acc)]"
                                : "border-line-2 text-tx-2 hover:border-line-3 hover:text-tx",
                        )}
                    >
                        {option.icon && (
                            <option.icon className={cn("mx-auto mb-1 size-4 transition-[color,scale] duration-240 ease-out", active && "scale-110 text-acc-tx")} />
                        )}
                        <span className="block truncate">{option.label}</span>
                        {option.hint && (
                            <span
                                className={cn(
                                    "block truncate font-sans text-[0.625rem] leading-4",
                                    active ? "text-acc-tx" : "text-tx-3",
                                )}
                            >
                                {option.hint}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

export function Toggle({
    icon: Icon,
    label,
    hint,
    checked,
    onChange,
    onLabel,
    offLabel,
    disabled,
}: {
    icon?: LucideIcon;
    label: string;
    hint?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    onLabel: string;
    offLabel: string;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className="flex w-full items-center justify-between gap-3 py-1 text-left disabled:opacity-50"
        >
            {Icon && <Icon className={cn("size-4 shrink-0", checked ? "text-acc-tx" : "text-tx-3")} />}
            <span className="min-w-0 flex-1">
                <span className="label block text-tx">{label}</span>
                {hint && (
                    <span className="mt-0.5 block text-xs leading-4 text-tx-3">
                        {hint}
                    </span>
                )}
            </span>
            <span
                className={cn(
                    "label flex h-5.5 shrink-0 items-center gap-1.5 border px-1.5 text-[0.625rem] transition-colors",
                    checked
                        ? "border-acc/50 bg-acc/10 text-acc-tx"
                        : "border-line-2 text-tx-3",
                )}
            >
                {checked ? onLabel : offLabel}
                <i
                    className={cn(
                        "size-2.5 border transition-[background-color,border-color,rotate] duration-240 ease-out",
                        checked ? "rotate-90 border-acc bg-acc" : "border-line-3",
                    )}
                />
            </span>
        </button>
    );
}

/** Positions of a curved slider, more than it has pixels. */
const CURVE_STEPS = 2000;

/**
 * The segmented meter slider. A curved one gives small values more of the
 * track: for sizes, where 20 or 21 matters and 600 or 610 doesn't.
 */
export function BlockSlider({
    value,
    min = 0,
    max = 100,
    step = 1,
    onChange,
    label,
    disabled,
    curved,
}: {
    value: number;
    min?: number;
    max?: number;
    step?: number;
    curved?: boolean;
    onChange: (value: number) => void;
    label: string;
    disabled?: boolean;
}) {
    const range = max - min;
    const clamped = Math.min(max, Math.max(min, value));
    const fromPosition = (position: number) => min + Math.round(((position / CURVE_STEPS) ** 2 * range) / step) * step;
    return (
        <SliderPrimitive.Root
            {...(curved
                ? { value: [Math.sqrt((clamped - min) / range) * CURVE_STEPS], min: 0, max: CURVE_STEPS, step: 1 }
                : { value: [value], min, max, step })}
            disabled={disabled}
            onValueChange={([next]) => onChange(curved ? fromPosition(next) : next)}
            onKeyDown={(e) => {
                const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
                if (!curved || !direction) return;
                // The keys count in real values, not in positions.
                e.preventDefault();
                onChange(Math.min(max, Math.max(min, clamped + direction * step * (e.shiftKey ? 10 : 1))));
            }}
            className="relative flex h-6 w-full touch-none items-center select-none data-disabled:opacity-50"
        >
            <SliderPrimitive.Track className="relative h-3.5 w-full border border-line-2 bg-panel p-px">
                <span className="block h-full bg-line-2 [mask:repeating-linear-gradient(90deg,#000_0_7px,transparent_7px_9px)]" />
                <span className="absolute inset-px [mask:repeating-linear-gradient(90deg,#000_0_7px,transparent_7px_9px)]">
                    <SliderPrimitive.Range className="absolute h-full bg-acc" />
                </span>
            </SliderPrimitive.Track>
            <SliderPrimitive.Thumb
                aria-label={label}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuenow={clamped}
                className="block h-5 w-1 bg-tx outline-offset-2"
            />
        </SliderPrimitive.Root>
    );
}

export function Meter({
    value,
    tone = "ok",
    className,
}: {
    /** 0–1 */
    value: number;
    tone?: Tone;
    className?: string;
}) {
    const fill: Record<Tone, string> = {
        acc: "bg-acc",
        ok: "bg-ok",
        err: "bg-err",
        mute: "bg-tx-3",
    };
    return (
        <div
            aria-hidden
            className={cn(
                "h-1.5 overflow-hidden rounded-full bg-line-2",
                className,
            )}
        >
            <div
                className={cn(
                    "h-full rounded-full transition-[width] duration-240 ease-out",
                    fill[tone],
                )}
                style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%` }}
            />
        </div>
    );
}

export function Field({
    suffix,
    label,
    invalid,
    className,
    inputClassName,
    ...props
}: ComponentProps<"input"> & {
    suffix?: string;
    label: string;
    invalid?: boolean;
    inputClassName?: string;
}) {
    return (
        <span
            className={cn(
                "flex h-8 min-w-0 items-center gap-2 border border-line-2 bg-panel px-2.5 transition-colors focus-within:border-acc",
                invalid && "border-err",
                className,
            )}
        >
            <input
                aria-label={label}
                spellCheck={false}
                autoComplete="off"
                className={cn(
                    "w-full min-w-0 [appearance:textfield] bg-transparent font-mono text-[0.8125rem] text-tx outline-none placeholder:text-tx-3 [&::-webkit-inner-spin-button]:appearance-none",
                    inputClassName,
                )}
                {...props}
            />
            {suffix && (
                <span className="label shrink-0 text-[0.625rem] text-tx-3">
                    {suffix}
                </span>
            )}
        </span>
    );
}

export function Kbd({ children }: { children: ReactNode }) {
    return (
        <kbd className="label inline-flex h-4.5 min-w-5 shrink-0 whitespace-nowrap items-center justify-center rounded-sm border border-line-3 px-1.5 text-[0.625rem] text-tx-2">
            {children}
        </kbd>
    );
}

export function Note({
    tone = "mute",
    children,
    className,
}: {
    tone?: "mute" | "acc" | "err" | "ok";
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            role={tone === "err" ? "alert" : undefined}
            className={cn(
                "flex gap-2.5 border border-l-2 px-3 py-2 text-xs leading-4.5",
                tone === "mute" && "border-line-2 border-l-tx-3 text-tx-2",
                tone === "ok" && "border-ok/40 border-l-ok bg-ok/8 text-tx",
                tone === "acc" && "border-acc/40 border-l-acc bg-acc/8 text-tx",
                tone === "err" &&
                    "animate-shake border-err/40 border-l-err bg-err/8 text-tx",
                className,
            )}
        >
            <span
                aria-hidden
                className={cn(
                    "font-mono",
                    tone === "acc" && "text-acc-tx",
                    tone === "err" && "text-err",
                    tone === "ok" && "text-ok",
                )}
            >
                {tone === "mute" ? "i" : tone === "ok" ? "✓" : "!"}
            </span>
            <div className="min-w-0 flex-1">{children}</div>
        </div>
    );
}

/** Opens and closes its content; closed content is not in the page. */
export function Collapse({ open, id, children }: { open: boolean; id?: string; children: ReactNode }) {
    const [mounted, setMounted] = useState(open);
    if (open && !mounted) setMounted(true);
    if (!mounted) return null;
    return (
        <div
            id={id}
            inert={!open}
            onTransitionEnd={(e) => e.target === e.currentTarget && !open && setMounted(false)}
            className={cn(
                "grid transition-[grid-template-rows,opacity] duration-240 ease-out",
                open ? "grid-rows-[1fr] starting:grid-rows-[0fr] starting:opacity-0" : "grid-rows-[0fr] opacity-0",
            )}
        >
            <div className="min-h-0 min-w-0 overflow-clip [overflow-clip-margin:6px]">{children}</div>
        </div>
    );
}

/** Settings section that opens and closes. */
export function Section({
    icon: Icon,
    title,
    value,
    accent,
    open,
    onToggle,
    disabled,
    children,
}: {
    icon: LucideIcon;
    title: string;
    /** Short summary shown while closed. */
    value?: ReactNode;
    accent?: boolean;
    open: boolean;
    onToggle: () => void;
    disabled?: boolean;
    children: ReactNode;
}) {
    const id = useId();
    return (
        <section className="border-t border-line">
            <h3>
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={id}
                    disabled={disabled}
                    onClick={onToggle}
                    className="group flex h-[2.625rem] w-full items-center gap-3 text-left disabled:opacity-50"
                >
                    <Icon
                        className={cn(
                            "size-4 shrink-0 transition-colors",
                            open ? "text-acc-tx" : "text-tx-3 group-hover:text-tx",
                        )}
                    />
                    <span className="shrink-0 text-sm font-medium text-tx">
                        {title}
                    </span>
                    <span
                        className={cn(
                            "ml-auto min-w-0 truncate font-mono text-xs",
                            accent ? "text-acc-tx" : "text-tx-3",
                        )}
                    >
                        {!open && value}
                    </span>
                    <ChevronDown
                        className={cn(
                            "size-4 shrink-0 text-tx-3 transition-transform duration-200 group-hover:text-tx",
                            open && "rotate-180",
                        )}
                    />
                </button>
            </h3>
            <Collapse open={open} id={id}>
                <div className="space-y-4 pb-4">{children}</div>
            </Collapse>
        </section>
    );
}

export function KeyValue({
    items,
}: {
    items: { label: string; value: ReactNode; tone?: "ok" | "acc" | "err" }[];
}) {
    return (
        <dl className="space-y-1.5">
            {items.map((item) => (
                <div key={item.label} className="flex items-baseline gap-3">
                    <dt className="label w-28 shrink-0 text-tx-3">
                        {item.label}
                    </dt>
                    <dd
                        className={cn(
                            "min-w-0 font-mono text-xs break-words",
                            item.tone === "ok" && "text-ok",
                            item.tone === "acc" && "text-acc-tx",
                            item.tone === "err" && "text-err",
                        )}
                    >
                        {item.value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

/** Delay helper for staggered entrances. */
export const stagger = (index: number): CSSProperties => ({
    animationDelay: `${Math.min(index, 8) * 80}ms`,
});
