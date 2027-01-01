// lib/code/regex.ts
//
// Runs patterns in a worker: a pattern that backtracks forever would freeze
// the page, while a worker can be stopped.

import type { AST } from "@eslint-community/regexpp";
import { format, type Locale, plural, type Translated } from "../i18n";
import type { regexMessages } from "../i18n/regex";
import type { RegexRequest, RegexResponse } from "./regex.worker";

const TIME_LIMIT_MS = 1500;

export type RegexRun =
    | ({ status: "done" } & RegexResponse)
    | { status: "slow" };

/** Runs the pattern; `signal` drops a run that is no longer needed. */
export function runRegex(request: RegexRequest, signal: AbortSignal): Promise<RegexRun> {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL("./regex.worker.ts", import.meta.url), { type: "module" });
        const finish = () => {
            clearTimeout(timer);
            worker.terminate();
        };
        let timer = setTimeout(() => {}, 0);
        signal.addEventListener("abort", () => {
            finish();
            reject(signal.reason);
        });
        worker.onmessage = ({ data }: MessageEvent<RegexResponse | "ready">) => {
            // Loading the worker doesn't count.
            if (data === "ready") {
                timer = setTimeout(() => {
                    finish();
                    resolve({ status: "slow" });
                }, TIME_LIMIT_MS);
                worker.postMessage(request);
                return;
            }
            finish();
            resolve({ status: "done", ...data });
        };
        worker.onerror = (event) => {
            finish();
            reject(new Error(event.message));
        };
    });
}

/** "/a+/gi" as pattern and flags; plain text is only a pattern. */
export function splitPattern(text: string): { pattern: string; flags: string } | null {
    const match = /^\s*\/((?:[^/\\\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+)\/([dgimsuvy]*)\s*$/.exec(text);
    return match && { pattern: match[1], flags: match[2] };
}

export const FLAGS = ["g", "i", "m", "s", "u", "y"] as const;

export type ExplainKind = "group" | "set" | "text" | "anchor" | "other";
export interface Explained {
    raw: string;
    text: string;
    kind: ExplainKind;
    depth: number;
}

type Messages = Translated<typeof regexMessages>;

/** What each part of a pattern means, from left to right. */
export async function explainPattern(pattern: string, flags: string, t: Messages, locale: Locale): Promise<Explained[]> {
    const { RegExpParser } = await import("@eslint-community/regexpp");
    const tree = new RegExpParser({ ecmaVersion: 2025 }).parsePattern(pattern, 0, pattern.length, {
        unicode: flags.includes("u"),
        unicodeSets: flags.includes("v"),
    });
    const result: Explained[] = [];

    const describeSet = (node: AST.CharacterSet): string => {
        switch (node.kind) {
            case "any":
                return flags.includes("s") ? t.anyWithLines : t.any;
            case "digit":
                return node.negate ? t.notDigit : t.digit;
            case "space":
                return node.negate ? t.notSpace : t.space;
            case "word":
                return node.negate ? t.notWord : t.word;
            default:
                return format(node.negate ? t.notProperty : t.property, {
                    name: [node.key, node.value].filter(Boolean).join("="),
                });
        }
    };

    const describeClass = (node: AST.CharacterClass | AST.ExpressionCharacterClass): string => {
        if (node.type === "ExpressionCharacterClass") return format(t.oneOf, { list: node.raw.slice(1, -1) });
        const parts = node.elements.map((element) => {
            switch (element.type) {
                case "CharacterClassRange":
                    return element.raw;
                case "CharacterSet":
                    return describeSet(element);
                case "Character":
                    return element.raw === " " ? t.spaceCharacter : element.raw.replace(/^\\(?=\W)/, "");
                default:
                    return element.raw;
            }
        });
        return format(node.negate ? t.noneOf : t.oneOf, { list: parts.join(", ") });
    };

    const describeCount = ({ min, max, greedy }: AST.Quantifier): string => {
        const count =
            min === 0 && max === 1 ? t.optional
            : min === 0 && max === Infinity ? t.zeroOrMore
            : min === 1 && max === Infinity ? t.oneOrMore
            : max === Infinity ? format(t.atLeast, { min })
            : min === max ? plural(locale, min, t.exactly)
            : format(t.between, { min, max });
        return greedy ? count : `${count}, ${t.lazy}`;
    };

    const visit = (node: AST.Element, depth: number, count = "", raw = node.raw) => {
        const add = (text: string, kind: ExplainKind) =>
            result.push({ raw, text: count ? `${text}, ${count}` : text, kind, depth });
        const visitAll = (alternatives: AST.Alternative[]) => visitAlternatives(alternatives, depth + 1);
        switch (node.type) {
            case "Quantifier":
                return visit(node.element, depth, describeCount(node), node.raw);
            case "CapturingGroup":
                add(node.name ? format(t.namedGroup, { name: node.name }) : t.group, "group");
                return visitAll(node.alternatives);
            case "Group":
                add(t.plainGroup, "group");
                return visitAll(node.alternatives);
            case "CharacterClass":
            case "ExpressionCharacterClass":
                return add(describeClass(node), "set");
            case "CharacterSet":
                return add(describeSet(node), "set");
            case "Backreference":
                return add(format(t.reference, { name: node.ref }), "group");
            case "Assertion":
                switch (node.kind) {
                    case "start":
                        return add(flags.includes("m") ? t.lineStart : t.textStart, "anchor");
                    case "end":
                        return add(flags.includes("m") ? t.lineEnd : t.textEnd, "anchor");
                    case "word":
                        return add(node.negate ? t.notBoundary : t.boundary, "anchor");
                    case "lookahead":
                        add(node.negate ? t.notAhead : t.ahead, "group");
                        return visitAll(node.alternatives);
                    case "lookbehind":
                        add(node.negate ? t.notBehind : t.behind, "group");
                        return visitAll(node.alternatives);
                }
                return;
            case "Character":
                return add(format(t.character, { text: String.fromCodePoint(node.value) }), "text");
        }
    };

    const visitAlternatives = (alternatives: AST.Alternative[], depth: number) => {
        alternatives.forEach((alternative, i) => {
            if (i > 0) result.push({ raw: "|", text: t.or, kind: "other", depth });
            const { elements } = alternative;
            for (let n = 0; n < elements.length; n++) {
                const run: AST.Character[] = [];
                while (elements[n + run.length]?.type === "Character") run.push(elements[n + run.length] as AST.Character);
                if (run.length > 1) {
                    result.push({
                        raw: run.map((character) => character.raw).join(""),
                        text: format(t.text, { text: run.map((character) => String.fromCodePoint(character.value)).join("") }),
                        kind: "text",
                        depth,
                    });
                    n += run.length - 1;
                } else {
                    visit(elements[n], depth);
                }
            }
        });
    };

    visitAlternatives(tree.alternatives, 0);
    return result;
}
