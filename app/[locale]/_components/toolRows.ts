import {
    AppWindow,
    Braces,
    Brush,
    Eraser,
    FilePenLine,
    GitCompare,
    KeyRound,
    type LucideIcon,
    Minimize2,
    Paintbrush,
    Regex,
    Repeat,
    Scaling,
    Shapes,
    SquareRoundCorner,
} from "lucide-react";
import type { Text } from "@/lib/i18n";

export interface ToolRow {
    /** After the language in the address. The part after # opens that tool. */
    path: string;
    icon: LucideIcon;
    title: Text;
    hint: Text;
}

const IMAGES = "/image-tools";

/** What people search for, in the words they use. */
export const IMAGE_ROWS: ToolRow[] = [
    {
        path: `${IMAGES}#convert`,
        icon: Repeat,
        title: ["Конвертер у WebP, PNG або JPG", "Convert to WebP, PNG or JPG", "Конвертер в WebP, PNG или JPG"],
        hint: ["Змінити формат багатьох файлів одразу", "Change the format of many files at once", "Изменить формат многих файлов сразу"],
    },
    {
        path: `${IMAGES}#compress`,
        icon: Minimize2,
        title: ["Стиснути зображення", "Compress images", "Сжать изображения"],
        hint: ["До потрібного розміру або з автоматичною якістю", "Pick a target size, or let Auto choose the quality", "До нужного размера или с автоматическим качеством"],
    },
    {
        path: `${IMAGES}#resize`,
        icon: Scaling,
        title: ["Змінити розмір і обрізати", "Resize and crop", "Изменить размер и обрезать"],
        hint: ["У пікселях, з будь-якими пропорціями", "By pixels, any ratio", "В пикселях, с любыми пропорциями"],
    },
    {
        path: `${IMAGES}#rename`,
        icon: FilePenLine,
        title: ["Перейменувати файли", "Rename files", "Переименовать файлы"],
        hint: ["По одному або всі за шаблоном", "One by one, or a prefix and suffix for all", "По одному или все по шаблону"],
    },
    {
        path: `${IMAGES}#corners`,
        icon: SquareRoundCorner,
        title: ["Заокруглити кути", "Round corners", "Скруглить углы"],
        hint: ["Радіус у пікселях, прозорі краї", "Radius in pixels, transparent edges", "Радиус в пикселях, прозрачные края"],
    },
    {
        path: `${IMAGES}#background`,
        icon: Eraser,
        title: ["Видалити фон", "Remove background", "Удалить фон"],
        hint: ["Модель працює на вашому пристрої", "The model runs on your device", "Модель работает на вашем устройстве"],
    },
    {
        path: `${IMAGES}#draw`,
        icon: Brush,
        title: ["Малювати й підписувати", "Draw and annotate", "Рисовать и подписывать"],
        hint: ["Текст, позначки, лінії й ластик", "Text, marks, lines and an eraser", "Текст, пометки, линии и ластик"],
    },
];

export const CODE_ROWS: ToolRow[] = [
    {
        path: "/code-tools/json",
        icon: Braces,
        title: ["Форматування й перевірка JSON", "JSON formatter and validator", "Форматирование и проверка JSON"],
        hint: ["Знайти помилки, зробити читабельним або стиснути", "Pretty-print, find errors, minify", "Найти ошибки, сделать читаемым или сжать"],
    },
    {
        path: "/code-tools/css",
        icon: Paintbrush,
        title: ["Стиснення CSS", "CSS minifier", "Сжатие CSS"],
        hint: ["Відформатувати або зробити min.css", "Format or minify to min.css", "Отформатировать или сделать min.css"],
    },
    {
        path: "/code-tools/svg",
        icon: Shapes,
        title: ["Перегляд SVG та SVG у PNG", "SVG viewer and SVG to PNG", "Просмотр SVG и SVG в PNG"],
        hint: ["Почистити, зберегти як PNG, WebP, ICO", "Clean up, export PNG, WebP, ICO", "Почистить, сохранить как PNG, WebP, ICO"],
    },
    {
        path: "/code-tools/favicon",
        icon: AppWindow,
        title: ["Генератор favicon", "Favicon generator", "Генератор favicon"],
        hint: ["Усі розміри, .ico і код для <head>", "All sizes, .ico and the <head> code", "Все размеры, .ico и код для <head>"],
    },
    {
        path: "/code-tools/jwt",
        icon: KeyRound,
        title: ["Декодер JWT", "JWT decoder", "Декодер JWT"],
        hint: ["Прочитати дані, перевірити строк і підпис", "Read claims, check expiry and signature", "Прочитать данные, проверить срок и подпись"],
    },
    {
        path: "/code-tools/regex",
        icon: Regex,
        title: ["Перевірка регулярних виразів", "Regex tester", "Проверка регулярных выражений"],
        hint: ["Збіги одразу, пояснення простими словами", "Live matches, explained in plain words", "Совпадения сразу, пояснение простыми словами"],
    },
    {
        path: "/code-tools/diff",
        icon: GitCompare,
        title: ["Порівняння текстів", "Diff checker", "Сравнение текстов"],
        hint: ["Два тексти поруч", "Compare two texts side by side", "Два текста рядом"],
    },
];
