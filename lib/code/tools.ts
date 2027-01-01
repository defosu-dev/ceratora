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
    /** For search engines, without the name of the site. */
    title: Text;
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
            "форматування, перевірка, стиснення",
            "format, validate, minify",
            "форматирование, проверка, сжатие",
        ],
        title: [
            "Форматування й перевірка JSON онлайн",
            "JSON formatter and validator online",
            "Форматирование и проверка JSON онлайн",
        ],
        description: [
            "Відформатуйте, перевірте або стисніть JSON онлайн. Ceratora покаже рядок із помилкою та виправить зайві коми, лапки й коментарі. Дані лишаються в браузері.",
            "Format, validate or minify JSON online. Ceratora points at the broken line and fixes trailing commas, quotes and comments. Your data stays in the browser.",
            "Отформатируйте, проверьте или сожмите JSON онлайн. Ceratora покажет строку с ошибкой и исправит лишние запятые, кавычки и комментарии. Всё прямо в браузере.",
        ],
        keywords: "json format validate minify beautify формат",
    },
    {
        id: "css",
        group: "format",
        icon: Paintbrush,
        name: same("CSS"),
        summary: [
            "форматування й min.css",
            "format and min.css",
            "форматирование и min.css",
        ],
        title: [
            "Стиснення й форматування CSS онлайн",
            "CSS minifier and formatter to min.css",
            "Сжатие и форматирование CSS онлайн",
        ],
        description: [
            "Стисніть CSS у .min.css або відформатуйте його онлайн. Підтримує вкладені правила, префікси для старих браузерів і source map. Файл лишається у вкладці.",
            "Minify CSS into a .min.css file or format it online. Handles nested rules, adds prefixes for older browsers and a source map. The file stays on your device.",
            "Сожмите CSS в .min.css или отформатируйте его онлайн. Поддерживает вложенные правила, префиксы для старых браузеров и source map. Файл остаётся у вас.",
        ],
        keywords: "css min minify style стилі стили",
    },
    {
        id: "yaml",
        group: "format",
        icon: FileCode2,
        name: same("YAML ↔ JSON"),
        summary: [
            "перетворення туди й назад",
            "convert both ways",
            "преобразование туда и обратно",
        ],
        title: [
            "Конвертер YAML у JSON і JSON у YAML онлайн",
            "YAML to JSON and JSON to YAML converter",
            "Конвертер YAML в JSON и JSON в YAML онлайн",
        ],
        description: [
            "Перетворіть YAML на JSON або JSON на YAML просто в браузері. Якщо в тексті є помилка, Ceratora покаже, у якому вона рядку. Безкоштовно й без реєстрації.",
            "Convert YAML to JSON or JSON to YAML right in the browser. If there is a mistake in the text, Ceratora shows you the exact line. Free and without sign-up.",
            "Преобразуйте YAML в JSON или JSON в YAML прямо в браузере. Если в тексте есть ошибка, Ceratora покажет, в какой она строке. Бесплатно и без регистрации.",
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
        title: [
            "Форматування SQL для PostgreSQL і MySQL",
            "SQL formatter for PostgreSQL and MySQL",
            "Форматирование SQL для PostgreSQL и MySQL",
        ],
        description: [
            "Зробіть довгий SQL-запит читабельним або стисніть його в один рядок. Підтримує PostgreSQL, MySQL, SQLite та інші бази. Сам запит нікуди не надсилається.",
            "Make a long SQL query readable or squeeze it into a single line. Works with PostgreSQL, MySQL, SQLite and other databases. The query stays in your browser.",
            "Сделайте длинный SQL-запрос читаемым или сожмите его в одну строку. Поддерживает PostgreSQL, MySQL, SQLite и другие базы. Запрос не попадает на сервер.",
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
        title: [
            "Кодування й декодування Base64 онлайн",
            "Base64 encode and decode text or files",
            "Кодирование и декодирование Base64 онлайн",
        ],
        description: [
            "Закодуйте текст або файл у Base64 чи data URI та розкодуйте назад. Якщо всередині зображення, ви одразу його побачите. Безкоштовно, просто в браузері.",
            "Encode text or a file to Base64 or a data URI, and decode it back. If there is a picture inside, you will see it right away. Free, and runs in your browser.",
            "Закодируйте текст или файл в Base64 либо data URI и раскодируйте обратно. Если внутри изображение, вы сразу его увидите. Бесплатно и прямо в браузере.",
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
        title: [
            "Кодування й декодування URL онлайн",
            "URL encoder, decoder and query parser",
            "Кодирование и декодирование URL онлайн",
        ],
        description: [
            "Закодуйте або розкодуйте адресу з %20 та іншими символами й подивіться, з чого вона складається: шлях, параметри, якір. Безкоштовно, просто в браузері.",
            "Encode or decode an address with %20 and other characters and see what it is made of: path, query parameters and fragment. Free, and runs in your browser.",
            "Закодируйте или раскодируйте адрес с %20 и другими символами и посмотрите, из чего он состоит: путь, параметры, якорь. Бесплатно и прямо в вашем браузере.",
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
        title: [
            "Декодер JWT і перевірка підпису онлайн",
            "JWT decoder and signature verifier",
            "Декодер JWT и проверка подписи онлайн",
        ],
        description: [
            "Подивіться, що всередині JWT, до якого часу він діє і чи справжній у нього підпис. Токен і ключ лишаються на вашому пристрої й більше ніде не зберігаються.",
            "See what is inside a JWT, when it expires and whether its signature is valid. The token and the key stay on your device and are never sent or saved anywhere.",
            "Посмотрите, что внутри JWT, до какого времени он действует и подлинная ли у него подпись. Токен и ключ остаются на вашем устройстве и нигде не хранятся.",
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
        title: [
            "Хеш MD5, SHA-1 і SHA-256 тексту чи файлу",
            "MD5, SHA-1 and SHA-256 hash generator",
            "Хеш MD5, SHA-1 и SHA-256 текста или файла",
        ],
        description: [
            "Обчисліть MD5, SHA-1, SHA-256 або SHA-512 для тексту чи файлу, звірте контрольну суму або зробіть HMAC із ключем. Усе рахується просто на вашому пристрої.",
            "Get the MD5, SHA-1, SHA-256 or SHA-512 hash of a text or a file, compare it with a checksum or make an HMAC with a key. Your file never leaves the device.",
            "Вычислите MD5, SHA-1, SHA-256 или SHA-512 для текста или файла, сверьте контрольную сумму или сделайте HMAC с ключом. Файл не покидает ваше устройство.",
        ],
        keywords: "hash md5 sha sha256 checksum hmac хеш",
    },
    {
        id: "regex",
        group: "text",
        icon: Regex,
        name: same("Regex"),
        summary: [
            "перевірка регулярних виразів",
            "test regular expressions",
            "проверка регулярных выражений",
        ],
        title: [
            "Перевірка регулярних виразів онлайн",
            "Regex tester with plain explanations",
            "Проверка регулярных выражений онлайн",
        ],
        description: [
            "Перевірте регулярний вираз JavaScript на своєму тексті. Ви одразу побачите збіги, групи й результат заміни, а кожну частину пояснено простими словами.",
            "Test a JavaScript regular expression on your own text. See matches, groups and the replacement live, with every part of the pattern explained in plain words.",
            "Проверьте регулярное выражение JavaScript на своём тексте. Вы сразу увидите совпадения, группы и результат замены, а каждая часть объяснена простым языком.",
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
        title: [
            "Порівняння двох текстів онлайн (Diff)",
            "Compare two texts online: diff checker",
            "Сравнение двух текстов онлайн (Diff)",
        ],
        description: [
            "Порівняйте два тексти або дві версії коду й побачте кожне змінене слово. Різницю можна скопіювати як .patch для git. Безкоштовно, просто у вашому браузері.",
            "Compare two texts or two versions of your code and see every changed word. Copy the difference as a .patch for git. Free, private and right in your browser.",
            "Сравните два текста или две версии кода и увидьте каждое изменённое слово. Разницу можно скопировать как .patch для git. Бесплатно и прямо в вашем браузере.",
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
        title: [
            "Конвертер регістру тексту й генератор slug",
            "Case converter and URL slug generator",
            "Конвертер регистра текста и генератор slug",
        ],
        description: [
            "Запишіть назву як camelCase, snake_case, kebab-case чи PascalCase або зробіть slug для адреси. Українські літери стають латиницею за паспортними правилами.",
            "Turn a name into camelCase, snake_case, kebab-case or PascalCase, or make a slug for a web address. Ukrainian and Russian letters are transliterated for you.",
            "Запишите название как camelCase, snake_case, kebab-case или PascalCase либо сделайте slug для адреса. Кириллица сама превратится в латиницу. Бесплатно.",
        ],
        keywords: "case camel snake kebab pascal slug translit транслітерація",
    },
    {
        id: "svg",
        group: "web",
        icon: Shapes,
        name: same("SVG"),
        summary: [
            "код, перегляд, збереження в PNG",
            "code, preview, export to PNG",
            "код, просмотр, сохранение в PNG",
        ],
        title: [
            "Перегляд SVG і конвертер SVG у PNG онлайн",
            "SVG viewer, cleaner and SVG to PNG",
            "Просмотр SVG и конвертер SVG в PNG онлайн",
        ],
        description: [
            "Почистіть код SVG, змініть кольори й розмір, подивіться результат і збережіть його як PNG, WebP, JPG або ICO. Безкоштовно, файл не потрапляє на сервер.",
            "Clean up SVG code, change its colors and size, preview the result and save it as PNG, WebP, JPG or ICO. Free, and the file is never uploaded to a server.",
            "Почистите код SVG, измените цвета и размер, посмотрите результат и сохраните его как PNG, WebP, JPG или ICO. Это бесплатно, и файл не попадает на сервер.",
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
        title: [
            "Генератор favicon: .ico, iOS та Android",
            "Favicon generator: ICO, iOS and Android",
            "Генератор favicon: .ico, iOS и Android",
        ],
        description: [
            "Зробіть із логотипа повний набір favicon: .ico, іконки для iOS та Android, site.webmanifest і готовий код для <head>. Безкоштовно, одним архівом .zip.",
            "Turn your logo into a full favicon pack: .ico, iOS and Android icons, site.webmanifest and ready code for <head>. Free, and everything comes in one .zip file.",
            "Сделайте из логотипа полный набор favicon: .ico, иконки для iOS и Android, site.webmanifest и готовый код для <head>. Всё бесплатно и одним архивом .zip.",
        ],
        keywords: "favicon ico icon apple touch manifest іконка иконка",
    },
    {
        id: "color",
        group: "web",
        icon: Palette,
        name: ["Колір", "Color", "Цвет"],
        summary: [
            "HEX, RGB, HSL, OKLCH і контраст",
            "HEX, RGB, HSL, OKLCH and contrast",
            "HEX, RGB, HSL, OKLCH и контраст",
        ],
        title: [
            "Конвертер кольорів HEX, RGB, HSL, OKLCH",
            "Color converter: HEX, RGB, HSL, OKLCH",
            "Конвертер цветов HEX, RGB, HSL, OKLCH",
        ],
        description: [
            "Переведіть колір між HEX, RGB, HSL та OKLCH, отримайте палітру відтінків від 50 до 950 і перевірте, чи легко читатиметься текст на такому тлі. Безкоштовно.",
            "Convert a color between HEX, RGB, HSL and OKLCH, get a palette of shades from 50 to 950 and check whether text on it has enough contrast. Free, no sign-up.",
            "Переведите цвет между HEX, RGB, HSL и OKLCH, получите палитру оттенков от 50 до 950 и проверьте, легко ли будет читаться текст на этом фоне. Бесплатно.",
        ],
        keywords: "color colour hex rgb hsl oklch contrast колір цвет",
    },
    {
        id: "timestamp",
        group: "web",
        icon: Clock,
        name: ["Unix-час", "Timestamp", "Unix-время"],
        summary: [
            "Unix-час у дату й назад",
            "Unix time to date and back",
            "Unix-время в дату и обратно",
        ],
        title: [
            "Конвертер Unix-часу в дату й назад",
            "Unix timestamp to date converter online",
            "Конвертер Unix-времени в дату и обратно",
        ],
        description: [
            "Переведіть Unix-час у звичайну дату або дату в Unix-час у будь-якому часовому поясі. Розпізнає секунди й мілісекунди, показує ще й ISO 8601. Безкоштовно.",
            "Turn a Unix timestamp into a readable date or a date into Unix time, in any time zone. Recognizes seconds and milliseconds and shows ISO 8601. Free to use.",
            "Переведите Unix-время в обычную дату или дату в Unix-время в любом часовом поясе. Распознаёт секунды и миллисекунды, показывает ещё и ISO 8601. Бесплатно.",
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
