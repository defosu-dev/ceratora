// lib/code/time.ts

export type TimeUnit = "s" | "ms" | "µs" | "ns";

const DIVIDERS: Record<TimeUnit, number> = { s: 1e-3, ms: 1, "µs": 1e3, ns: 1e6 };

/** Guesses the unit from the size, for dates from 1973 on. */
export function guessUnit(value: number): TimeUnit {
    const size = Math.abs(value);
    return size < 1e11 ? "s" : size < 1e14 ? "ms" : size < 1e17 ? "µs" : "ns";
}

export interface ParsedTime {
    /** Milliseconds since 1970. */
    time: number;
    /** Null when the text was a date. */
    unit: TimeUnit | null;
}

export function parseTime(text: string): ParsedTime | null {
    const trimmed = text.trim();
    if (/^[-+]?\d+(\.\d+)?$/.test(trimmed)) {
        const value = Number(trimmed);
        const unit = guessUnit(value);
        const time = value / DIVIDERS[unit];
        return Math.abs(time) <= 8.64e15 ? { time, unit } : null;
    }
    // 24.12.2026 14:30 and 24/12/2026: the day comes first.
    const local = /^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(trimmed);
    if (local) {
        const [day, month, year, hour = 0, minute = 0, second = 0] = local.slice(1).map((part) => Number(part ?? 0));
        const date = new Date(year, month - 1, day, hour, minute, second);
        return date.getMonth() === month - 1 && date.getDate() === day
            ? { time: date.getTime(), unit: null }
            : null;
    }
    // Without a letter or two dashes it isn't a date; Date.parse guesses.
    if (!/\d{4}-\d|[a-z]{3}/i.test(trimmed) || !/\d/.test(trimmed)) return null;
    const time = Date.parse(trimmed.replace(/^(\d{4}-\d{2}-\d{2}) (?=\d)/, "$1T"));
    return Number.isNaN(time) ? null : { time, unit: null };
}

/** "3 hours ago" or "in 2 days". */
export function formatRelative(time: number, now: number, locale: string): string {
    const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    const seconds = Math.round((time - now) / 1000);
    const steps: [Intl.RelativeTimeFormatUnit, number][] = [
        ["year", 31_557_600],
        ["month", 2_629_800],
        ["day", 86_400],
        ["hour", 3600],
        ["minute", 60],
    ];
    const step = steps.find(([, size]) => Math.abs(seconds) >= size);
    return step
        ? formatter.format(Math.round(seconds / step[1]), step[0])
        : formatter.format(seconds, "second");
}

export function formatDate(time: number, locale: string, timeZone?: string): string {
    return new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "medium",
        timeZone,
    }).format(time);
}

/** "UTC+2" for a zone at a moment. */
export function getOffsetName(time: number, timeZone?: string): string {
    const name = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "shortOffset" })
        .formatToParts(time)
        .find((part) => part.type === "timeZoneName")!.value;
    return name.replace("GMT", "UTC").replace(/[+-]0$/, "");
}

/** ISO 8601 with the offset of the zone. */
export function formatIso(time: number, timeZone: string): string {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en", {
            timeZone,
            hourCycle: "h23",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            timeZoneName: "longOffset",
        })
            .formatToParts(time)
            .map((part) => [part.type, part.value]),
    );
    const offset = parts.timeZoneName.replace(/^GMT([+-]00:00)?$/, "Z").replace("GMT", "");
    return `${parts.year.padStart(4, "0")}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${offset}`;
}
