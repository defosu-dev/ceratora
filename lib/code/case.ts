// lib/code/case.ts

/** Ukrainian passport rules; a letter that starts a word can differ. */
const UKRAINIAN: Record<string, string | [start: string, inside: string]> = {
    а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: ["ye", "ie"],
    ж: "zh", з: "z", и: "y", і: "i", ї: ["yi", "i"], й: ["y", "i"], к: "k",
    л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
    ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: ["yu", "iu"],
    я: ["ya", "ia"], "'": "", "’": "", "ʼ": "",
};
const RUSSIAN: typeof UKRAINIAN = {
    ...UKRAINIAN,
    г: "g", е: "e", ё: "yo", и: "i", й: "y", ъ: "", ы: "y", э: "e", ю: "yu", я: "ya",
};
const OTHER: Record<string, string> = {
    ß: "ss", æ: "ae", œ: "oe", ø: "o", đ: "d", ł: "l", þ: "th", ð: "d", ı: "i", ў: "u",
};

/** Turns Cyrillic and accented letters into plain Latin ones. */
export function transliterate(text: string): string {
    const isRussian = /[ыэъё]/i.test(text) && !/[іїєґ]/i.test(text);
    const table = isRussian ? RUSSIAN : UKRAINIAN;
    let result = "";
    let previous = "";
    const source = text.normalize("NFC").replace(/зг/g, "zgh").replace(/Зг/g, "Zgh");
    for (const char of source) {
        const lower = char.toLowerCase();
        const entry = table[lower] ?? OTHER[lower];
        if (entry === undefined || (lower === "'" && !/\p{Script=Cyrillic}/u.test(previous))) {
            result += char;
        } else {
            const latin = Array.isArray(entry)
                ? entry[/[\p{L}'’ʼ]/u.test(previous) ? 1 : 0]
                : entry;
            result += char === lower ? latin : latin.charAt(0).toUpperCase() + latin.slice(1);
        }
        previous = char;
    }
    return result.normalize("NFD").replace(/\p{M}/gu, "");
}

export const splitWords = (text: string): string[] =>
    text.match(
        /\p{Lu}+(?=\p{Lu}[\p{Ll}\p{M}])|\p{Lu}?[\p{Ll}\p{M}'’ʼ]+|\p{Lu}+|\p{Lo}+|\p{N}+/gu,
    ) ?? [];

const capitalize = (word: string) =>
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

export const CASES = {
    camelCase: (text) =>
        splitWords(text)
            .map((word, i) => (i === 0 ? word.toLowerCase() : capitalize(word)))
            .join(""),
    PascalCase: (text) => splitWords(text).map(capitalize).join(""),
    snake_case: (text) => splitWords(text).join("_").toLowerCase(),
    "kebab-case": (text) => splitWords(text).join("-").toLowerCase(),
    CONSTANT_CASE: (text) => splitWords(text).join("_").toUpperCase(),
    "dot.case": (text) => splitWords(text).join(".").toLowerCase(),
    "Title Case": (text) =>
        text.toLowerCase().replace(/(^|[\s([{«“"—-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase()),
    "Sentence case": (text) =>
        text.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase()),
    lowercase: (text) => text.toLowerCase(),
    UPPERCASE: (text) => text.toUpperCase(),
} satisfies Record<string, (text: string) => string>;

export type CaseName = keyof typeof CASES;
export const CASE_NAMES = Object.keys(CASES) as CaseName[];

/** Each line on its own. */
export const changeCase = (text: string, name: CaseName) =>
    text.split("\n").map(CASES[name]).join("\n");

export interface SlugOptions {
    separator: "-" | "_";
    /** 0 for no limit. */
    maxLength: number;
    transliterate: boolean;
}

export function getSlug(text: string, options: SlugOptions): string {
    const { separator, maxLength } = options;
    const source = options.transliterate ? transliterate(text) : text;
    const words =
        source
            .toLowerCase()
            .replace(/['’ʼ]/g, "")
            .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
    let slug = words.join(separator);
    if (maxLength > 0 && slug.length > maxLength) {
        // Cut between words when the first one fits.
        const cut = slug.slice(0, maxLength + 1).lastIndexOf(separator);
        slug = slug.slice(0, cut > 0 ? cut : maxLength);
    }
    return slug;
}
