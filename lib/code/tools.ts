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
    /** One line under the name. */
    summary: Text;
    /** For search engines. */
    description: Text;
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
        description: [
            "Відформатуйте, перевірте або стисніть JSON. Ceratora показує рядок з помилкою і виправляє зайві коми, лапки та коментарі. Усе працює у вашому браузері.",
            "Format, validate or minify JSON. Ceratora points at the broken line and fixes trailing commas, quotes and comments. Everything runs in your browser.",
            "Отформатируйте, проверьте или сожмите JSON. Ceratora показывает строку с ошибкой и исправляет лишние запятые, кавычки и комментарии. Всё работает в вашем браузере.",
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
        description: [
            "Зробіть із CSS файл .min.css або відформатуйте його. Підтримка вкладених правил, префікси для старих браузерів і source map. Файл не залишає пристрій.",
            "Turn CSS into a .min.css file or format it. Handles nested rules, adds prefixes for older browsers and a source map. The file never leaves your device.",
            "Сделайте из CSS файл .min.css или отформатируйте его. Поддержка вложенных правил, префиксы для старых браузеров и source map. Файл не покидает устройство.",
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
        description: [
            "Перетворіть YAML на JSON або JSON на YAML прямо в браузері. Помилки показано з номером рядка.",
            "Convert YAML to JSON or JSON to YAML right in the browser. Mistakes are shown with their line number.",
            "Преобразуйте YAML в JSON или JSON в YAML прямо в браузере. Ошибки показаны с номером строки.",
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
        description: [
            "Відформатуйте SQL-запит для PostgreSQL, MySQL, SQLite та інших баз або стисніть його в один рядок. Запит не залишає браузер.",
            "Format an SQL query for PostgreSQL, MySQL, SQLite and other databases, or squeeze it into one line. The query stays in your browser.",
            "Отформатируйте SQL-запрос для PostgreSQL, MySQL, SQLite и других баз или сожмите его в одну строку. Запрос не покидает браузер.",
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
        description: [
            "Закодуйте текст або файл у Base64 чи data URI та розкодуйте назад. Зображення всередині Base64 видно одразу.",
            "Encode text or a file to Base64 or a data URI, and decode it back. Pictures inside Base64 are shown at once.",
            "Закодируйте текст или файл в Base64 либо data URI и раскодируйте обратно. Изображение внутри Base64 видно сразу.",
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
        description: [
            "Закодуйте або розкодуйте адресу з %20 і розберіть її на шлях та параметри.",
            "Encode or decode an address with %20 and split it into its path and parameters.",
            "Закодируйте или раскодируйте адрес с %20 и разберите его на путь и параметры.",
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
        description: [
            "Подивіться, що всередині JWT, коли він спливає і чи правильний підпис. Токен і ключ не залишають пристрій і не зберігаються.",
            "See what is inside a JWT, when it expires and whether its signature is valid. The token and key stay on your device and are not saved.",
            "Посмотрите, что внутри JWT, когда он истекает и верна ли подпись. Токен и ключ не покидают устройство и не сохраняются.",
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
        description: [
            "Обчисліть MD5, SHA-1, SHA-256 або SHA-512 для тексту чи файлу, порівняйте контрольну суму або зробіть HMAC.",
            "Get the MD5, SHA-1, SHA-256 or SHA-512 of a text or file, compare a checksum or make an HMAC.",
            "Вычислите MD5, SHA-1, SHA-256 или SHA-512 для текста или файла, сравните контрольную сумму или сделайте HMAC.",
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
        description: [
            "Перевірте регулярний вираз JavaScript на своєму тексті. Видно збіги, групи, заміну й пояснення кожної частини.",
            "Test a JavaScript regular expression on your own text. See matches, groups, the replacement and what each part means.",
            "Проверьте регулярное выражение JavaScript на своём тексте. Видны совпадения, группы, замена и пояснение каждой части.",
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
        description: [
            "Порівняйте два тексти поруч або разом, побачте змінені слова і збережіть різницю як .patch.",
            "Compare two texts side by side or inline, see the changed words and save the difference as a .patch.",
            "Сравните два текста рядом или вместе, увидьте изменённые слова и сохраните разницу как .patch.",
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
        description: [
            "Перетворіть назву на camelCase, snake_case, kebab-case та інші або зробіть slug з української за паспортними правилами.",
            "Turn a name into camelCase, snake_case, kebab-case and more, or make a slug with Ukrainian passport transliteration.",
            "Преобразуйте название в camelCase, snake_case, kebab-case и другие или сделайте slug с транслитерацией.",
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
        description: [
            "Почистіть код SVG, змініть кольори й розмір, подивіться результат і збережіть як PNG, WebP, JPG або ICO.",
            "Clean up SVG code, change its colours and size, preview it and save it as PNG, WebP, JPG or ICO.",
            "Почистите код SVG, измените цвета и размер, посмотрите результат и сохраните как PNG, WebP, JPG или ICO.",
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
        description: [
            "Зробіть з логотипа повний набір favicon: .ico, іконки для iOS та Android, site.webmanifest і код для <head>.",
            "Turn a logo into a full favicon pack: .ico, iOS and Android icons, site.webmanifest and the code for <head>.",
            "Сделайте из логотипа полный набор favicon: .ico, иконки для iOS и Android, site.webmanifest и код для <head>.",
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
        description: [
            "Переведіть колір між HEX, RGB, HSL та OKLCH, отримайте відтінки від 50 до 950 і перевірте контраст тексту.",
            "Convert a colour between HEX, RGB, HSL and OKLCH, get shades from 50 to 950 and check text contrast.",
            "Переведите цвет между HEX, RGB, HSL и OKLCH, получите оттенки от 50 до 950 и проверьте контраст текста.",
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
        description: [
            "Переведіть Unix-час у дату або дату в Unix-час у будь-якому часовому поясі.",
            "Turn Unix time into a date or a date into Unix time, in any time zone.",
            "Переведите Unix-время в дату или дату в Unix-время в любом часовом поясе.",
        ],
        keywords: "unix time timestamp date epoch iso час дата время",
    },
];

export const getTool = (id: string) =>
    CODE_TOOLS.find((tool) => tool.id === id);

/** Position in the list as shown in the design: 01, 02, … */
export const getToolNumber = (id: ToolId) =>
    String(CODE_TOOLS.findIndex((tool) => tool.id === id) + 1).padStart(2, "0");

export const isToolId = (value: string): value is ToolId =>
    CODE_TOOLS.some((tool) => tool.id === value);
