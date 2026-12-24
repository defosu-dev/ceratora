// lib/code/regex.worker.ts

export interface RegexRequest {
    pattern: string;
    flags: string;
    text: string;
    /** Null when nothing is replaced. */
    replacement: string | null;
}

export interface RegexGroup {
    name: string;
    value: string | null;
    start: number;
    end: number;
}

export interface RegexMatch {
    start: number;
    end: number;
    groups: RegexGroup[];
}

export interface RegexResponse {
    matches: RegexMatch[];
    /** There are more matches than the list holds. */
    more: boolean;
    replaced: string | null;
    ms: number;
}

const MAX_MATCHES = 2000;

addEventListener("message", ({ data }: MessageEvent<RegexRequest>) => {
    const { pattern, flags, text, replacement } = data;
    const regex = new RegExp(pattern, flags.includes("d") ? flags : `${flags}d`);
    const isAll = flags.includes("g");
    const started = performance.now();
    const matches: RegexMatch[] = [];
    let more = false;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text))) {
        if (matches.length === MAX_MATCHES) {
            more = true;
            break;
        }
        const names = new Map<number, string>();
        const indices = match.indices!;
        for (const [name, range] of Object.entries(indices.groups ?? {})) {
            const index = indices.findIndex(
                (other, i) => i > 0 && !names.has(i) && other === range,
            );
            if (index > 0) names.set(index, name);
        }
        matches.push({
            start: match.index,
            end: match.index + match[0].length,
            groups: match.slice(1).map((value, i) => ({
                name: names.get(i + 1) ?? String(i + 1),
                value: value ?? null,
                start: indices[i + 1]?.[0] ?? -1,
                end: indices[i + 1]?.[1] ?? -1,
            })),
        });
        if (!isAll) break;
        // An empty match would be found again and again.
        if (match[0] === "") regex.lastIndex += 1;
    }
    const ms = performance.now() - started;
    regex.lastIndex = 0;
    postMessage({
        matches,
        more,
        replaced: replacement === null ? null : text.replace(regex, replacement),
        ms,
    } satisfies RegexResponse);
});

postMessage("ready");
