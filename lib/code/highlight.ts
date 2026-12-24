// lib/code/highlight.ts

export type TokenKind = "key" | "str" | "num" | "kw" | "punct" | "comment" | "err";
export interface Token {
    text: string;
    kind: TokenKind | null;
}

export type Language = "json" | "css" | "yaml" | "sql" | "markup" | "jwt" | "url";

type Rule = [pattern: string, kind: TokenKind | null];

const NUMBER = String.raw`-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?`;

/** The first rule that matches wins. */
const RULES: Record<Language, Rule[]> = {
    json: [
        [String.raw`"(?:[^"\\\n]|\\.)*"(?=\s*:)`, "key"],
        [String.raw`"(?:[^"\\\n]|\\.)*"?`, "str"],
        [String.raw`//[^\n]*|/\*[\s\S]*?\*/`, "comment"],
        [String.raw`\b(?:true|false|null)\b`, "kw"],
        [NUMBER, "num"],
        [String.raw`[{}[\],:]+`, "punct"],
    ],
    css: [
        [String.raw`/\*[\s\S]*?(?:\*/|$)`, "comment"],
        [String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'`, "str"],
        [String.raw`@[\w-]+|!important`, "kw"],
        [String.raw`(?<=[{;]\s*|\*/\s*)[\w-]+(?=\s*:(?![^;{}]*\{))`, "num"],
        [String.raw`(?<=:[^{};]*)(?:#[\da-fA-F]{3,8}\b|-?(?:\d*\.)?\d+(?:%|[a-z]+)?)`, "str"],
        [String.raw`[{}();:,]`, "punct"],
        [String.raw`[^{};/"'@\s][^{};/"'@]*(?=\{)`, "kw"],
    ],
    yaml: [
        [String.raw`(?<=^|\s)#[^\n]*`, "comment"],
        [String.raw`(?<=^[ \t-]*)(?:"[^"\n]*"|'[^'\n]*'|[^\s#:,[\]{}"'-][^\n:#]*?)(?=\s*:(?:\s|$))`, "key"],
        [String.raw`"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'`, "str"],
        [String.raw`^---$|^\.\.\.$|[&*!][\w!/-]+|\b(?:true|false|null|yes|no)\b|~`, "kw"],
        [String.raw`(?<=[\s[,])-?\d+(?:\.\d+)?(?=\s*(?:$|[,\]}]))`, "num"],
        [String.raw`[-:,[\]{}|>](?=\s|$)|[[\]{},]`, "punct"],
    ],
    sql: [
        [String.raw`--[^\n]*|/\*[\s\S]*?\*/`, "comment"],
        [String.raw`'(?:[^']|'')*'`, "str"],
        [
            String.raw`\b(?:select|distinct|from|where|and|or|not|in|is|null|like|between|exists|join|inner|left|right|full|outer|cross|on|using|group|order|by|having|limit|offset|fetch|union|all|intersect|except|insert|into|values|update|set|delete|create|alter|drop|table|view|index|database|schema|primary|foreign|key|references|default|unique|check|constraint|as|case|when|then|else|end|with|recursive|returning|asc|desc|true|false|begin|commit|rollback|if|over|partition|cast)\b`,
            "kw",
        ],
        [String.raw`"[^"\n]*"|` + "`[^`\\n]*`", "key"],
        [String.raw`\b\w+(?=\()`, "num"],
        [NUMBER, "num"],
        [String.raw`[(),;.=<>*+/%|-]+`, "punct"],
    ],
    markup: [
        [String.raw`<!--[\s\S]*?(?:-->|$)|<\?[\s\S]*?\?>|<![^>]*>`, "comment"],
        [String.raw`(?<=</?)[\w:-]+`, "kw"],
        [String.raw`[\w:-]+(?=\s*=\s*["'])`, "num"],
        [String.raw`(?<==\s*)(?:"[^"]*"|'[^']*')`, "str"],
        [String.raw`</?|/?>|=`, "punct"],
    ],
    jwt: [
        [String.raw`(?<=^\s*(?:Bearer\s+)?)[\w-]+(?=\.)`, "kw"],
        [String.raw`(?<=^\s*(?:Bearer\s+)?[\w-]+\.)[\w-]+`, "num"],
        [String.raw`(?<=^\s*(?:Bearer\s+)?[\w-]+\.[\w-]+\.)[\w-]+`, "str"],
        [String.raw`\.`, "punct"],
    ],
    url: [
        [String.raw`(?:%[\da-fA-F]{2})+`, "num"],
        [String.raw`(?<=[?&])[^=&#\n]+(?==)`, "kw"],
        [String.raw`(?<==)[^&#\n%]+`, "str"],
        [String.raw`[?&=#]`, "punct"],
    ],
};

const compiled = new Map<Language, RegExp>();

function getPattern(language: Language): RegExp {
    let pattern = compiled.get(language);
    if (!pattern) {
        const flags = language === "sql" ? "gim" : language === "yaml" ? "gm" : "g";
        pattern = new RegExp(RULES[language].map(([source]) => `(${source})`).join("|"), flags);
        compiled.set(language, pattern);
    }
    return pattern;
}

export function tokenize(text: string, language: Language): Token[] {
    const tokens: Token[] = [];
    const rules = RULES[language];
    let position = 0;
    for (const match of text.matchAll(getPattern(language))) {
        if (match[0] === "") continue;
        if (match.index > position) {
            tokens.push({ text: text.slice(position, match.index), kind: null });
        }
        const rule = match.findIndex((group, i) => i > 0 && group !== undefined) - 1;
        tokens.push({ text: match[0], kind: rules[rule][1] });
        position = match.index + match[0].length;
    }
    if (position < text.length) tokens.push({ text: text.slice(position), kind: null });
    return tokens;
}

export interface Mark {
    start: number;
    end: number;
    className: string;
}

export interface Piece {
    text: string;
    kind: TokenKind | null;
    /** Classes of the marks over the piece. */
    className: string;
}

/** Splits tokens into lines, and where marks start and end. */
export function getLines(text: string, language: Language | null, marks: Mark[] = []): Piece[][] {
    const tokens = language ? tokenize(text, language) : [{ text, kind: null }];
    const edges = [...new Set(marks.flatMap((mark) => [mark.start, mark.end]))].sort((a, b) => a - b);
    const lines: Piece[][] = [[]];
    let position = 0;
    let edge = 0;
    const push = (part: string, kind: TokenKind | null) => {
        const className = marks
            .filter((mark) => mark.start <= position && mark.end > position)
            .map((mark) => mark.className)
            .join(" ");
        part.split("\n").forEach((line, i) => {
            if (i > 0) lines.push([]);
            if (line) lines.at(-1)!.push({ text: line, kind, className });
        });
        position += part.length;
    };
    for (const token of tokens) {
        let rest = token.text;
        while (edge < edges.length && edges[edge] <= position) edge++;
        while (edge < edges.length && edges[edge] < position + rest.length) {
            const length = edges[edge] - position;
            push(rest.slice(0, length), token.kind);
            rest = rest.slice(length);
            edge++;
        }
        push(rest, token.kind);
    }
    return lines;
}
