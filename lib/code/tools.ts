// lib/code/tools.ts

import {
    Binary,
    Braces,
    CaseSensitive,
    Clock,
    Database,
    FileCode2,
    GitCompareArrows,
    Hash,
    KeyRound,
    Link2,
    type LucideIcon,
    Palette,
    PanelTop,
    Paintbrush,
    Regex,
    Shapes,
} from "lucide-react";
import type { Text } from "@/lib/i18n";

export type ToolId =
    | "json"
    | "css"
    | "yaml"
    | "sql"
    | "base64"
    | "url"
    | "jwt"
    | "hash"
    | "regex"
    | "diff"
    | "case"
    | "svg"
    | "favicon"
    | "color"
    | "timestamp";

export type ToolGroup = "format" | "encode" | "text" | "web";

export interface CodeTool {
    id: ToolId;
    group: ToolGroup;
    icon: LucideIcon;
    name: Text;
    /** One line under the name; also the page description. */
    summary: Text;
    /** Extra words for the tool search. */
    keywords: string;
}

export const TOOL_GROUPS: { id: ToolGroup; name: Text }[] = [
    { id: "format", name: ["Формат", "Format", "Формат"] },
    { id: "encode", name: ["Кодування", "Encode", "Кодирование"] },
    { id: "text", name: ["Текст", "Text", "Текст"] },
    { id: "web", name: ["Веб", "Web", "Веб"] },
];

const same = (name: string): Text => [name, name, name];

export const CODE_TOOLS: CodeTool[] = [
    {
        id: "json",
        group: "format",
        icon: Braces,
        name: same("JSON"),
        summary: [
            "форматування, перевірка, мініфікація",
            "format, validate, minify",
            "форматирование, проверка, минификация",
        ],
        keywords: "json format validate minify beautify формат",
    },
    {
        id: "css",
        group: "format",
        icon: Paintbrush,
        name: same("CSS"),
        summary: [
            "форматування і min.css",
            "format and min.css",
            "форматирование и min.css",
        ],
        keywords: "css min minify style стилі стили",
    },
    {
        id: "yaml",
        group: "format",
        icon: FileCode2,
        name: same("YAML ↔ JSON"),
        summary: [
            "перетворення в обидва боки",
            "convert both ways",
            "преобразование в обе стороны",
        ],
        keywords: "yaml yml json convert конвертація",
    },
    {
        id: "sql",
        group: "format",
        icon: Database,
        name: same("SQL"),
        summary: [
            "форматування запитів",
            "format queries",
            "форматирование запросов",
        ],
        keywords: "sql query select database запит запрос",
    },
    {
        id: "base64",
        group: "encode",
        icon: Binary,
        name: same("Base64"),
        summary: [
            "кодування тексту й файлів",
            "encode and decode text and files",
            "кодирование текста и файлов",
        ],
        keywords: "base64 encode decode data uri",
    },
    {
        id: "url",
        group: "encode",
        icon: Link2,
        name: same("URL"),
        summary: [
            "кодування й розбір адреси",
            "encode, decode and split an address",
            "кодирование и разбор адреса",
        ],
        keywords: "url uri encode decode query params адреса",
    },
    {
        id: "jwt",
        group: "encode",
        icon: KeyRound,
        name: same("JWT"),
        summary: [
            "розбір токена й перевірка підпису",
            "decode a token and check its signature",
            "разбор токена и проверка подписи",
        ],
        keywords: "jwt token bearer claims токен",
    },
    {
        id: "hash",
        group: "encode",
        icon: Hash,
        name: same("Hash"),
        summary: [
            "MD5, SHA-1, SHA-256, SHA-512",
            "MD5, SHA-1, SHA-256, SHA-512",
            "MD5, SHA-1, SHA-256, SHA-512",
        ],
        keywords: "hash md5 sha sha256 checksum hmac хеш",
    },
    {
        id: "regex",
        group: "text",
        icon: Regex,
        name: same("Regex"),
        summary: [
            "перевірка виразів JavaScript",
            "test JavaScript expressions",
            "проверка выражений JavaScript",
        ],
        keywords: "regex regexp pattern match регулярні вирази регулярные",
    },
    {
        id: "diff",
        group: "text",
        icon: GitCompareArrows,
        name: same("Diff"),
        summary: [
            "порівняння двох текстів",
            "compare two texts",
            "сравнение двух текстов",
        ],
        keywords: "diff compare patch різниця разница порівняння",
    },
    {
        id: "case",
        group: "text",
        icon: CaseSensitive,
        name: ["Регістр і slug", "Case & slug", "Регистр и slug"],
        summary: [
            "camelCase, snake_case, slug",
            "camelCase, snake_case, slug",
            "camelCase, snake_case, slug",
        ],
        keywords: "case camel snake kebab pascal slug translit транслітерація",
    },
    {
        id: "svg",
        group: "web",
        icon: Shapes,
        name: same("SVG"),
        summary: [
            "код, перегляд, експорт у PNG",
            "code, preview, export to PNG",
            "код, просмотр, экспорт в PNG",
        ],
        keywords: "svg icon vector png webp ico іконка иконка",
    },
    {
        id: "favicon",
        group: "web",
        icon: PanelTop,
        name: same("Favicon"),
        summary: [
            "усі розміри, .ico і код для head",
            "every size, .ico and the head code",
            "все размеры, .ico и код для head",
        ],
        keywords: "favicon ico icon apple touch manifest іконка иконка",
    },
    {
        id: "color",
        group: "web",
        icon: Palette,
        name: ["Колір", "Colour", "Цвет"],
        summary: [
            "HEX, RGB, HSL, OKLCH і контраст",
            "HEX, RGB, HSL, OKLCH and contrast",
            "HEX, RGB, HSL, OKLCH и контраст",
        ],
        keywords: "color colour hex rgb hsl oklch contrast колір цвет",
    },
    {
        id: "timestamp",
        group: "web",
        icon: Clock,
        name: ["Unix-час", "Timestamp", "Unix-время"],
        summary: [
            "Unix-час і дати в обидва боки",
            "Unix time and dates, both ways",
            "Unix-время и даты в обе стороны",
        ],
        keywords: "unix time timestamp date epoch iso час дата время",
    },
];

export const getTool = (id: string) =>
    CODE_TOOLS.find((tool) => tool.id === id);

/** Position in the list as shown in the design: 01, 02, … */
export const getToolNumber = (id: ToolId) =>
    String(CODE_TOOLS.findIndex((tool) => tool.id === id) + 1).padStart(2, "0");
