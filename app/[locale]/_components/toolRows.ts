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
        hint: ["Одразу багато файлів, зокрема HEIC з iPhone", "Many files at once, including HEIC from an iPhone", "Сразу много файлов, включая HEIC с iPhone"],
    },
    {
        path: `${IMAGES}#compress`,
        icon: Minimize2,
        title: ["Стиснути зображення", "Compress images", "Сжать изображения"],
        hint: ["До потрібної ваги або без втрати якості", "Down to a target size, or with no quality loss", "До нужного веса или без потери качества"],
    },
    {
        path: `${IMAGES}#resize`,
        icon: Scaling,
        title: ["Змінити розмір і обрізати", "Resize and crop", "Изменить размер и обрезать"],
        hint: ["Точно в пікселях або за пропорціями", "To exact pixels or by ratio", "Точно в пикселях или по пропорциям"],
    },
    {
        path: `${IMAGES}#rename`,
        icon: FilePenLine,
        title: ["Перейменувати файли", "Rename files", "Переименовать файлы"],
        hint: ["По одному або всі разом", "One by one or all at once", "По одному или все вместе"],
    },
    {
        path: `${IMAGES}#corners`,
        icon: SquareRoundCorner,
        title: ["Заокруглити кути", "Round corners", "Скруглить углы"],
        hint: ["Від легкого заокруглення до кола", "From a slight curve to a full circle", "От лёгкого скругления до круга"],
    },
    {
        path: `${IMAGES}#background`,
        icon: Eraser,
        title: ["Видалити фон", "Remove background", "Удалить фон"],
        hint: ["Нейромережа працює на вашому пристрої", "The neural network runs on your device", "Нейросеть работает на вашем устройстве"],
    },
    {
        path: `${IMAGES}#draw`,
        icon: Brush,
        title: ["Малювати й додавати текст", "Draw and add text", "Рисовать и добавлять текст"],
        hint: ["Пензель, лінії, написи й гумка", "Brush, lines, captions and an eraser", "Кисть, линии, надписи и ластик"],
    },
];

export const CODE_ROWS: ToolRow[] = [
    {
        path: "/code-tools/json",
        icon: Braces,
        title: ["Форматування й перевірка JSON", "JSON formatter and validator", "Форматирование и проверка JSON"],
        hint: ["Знайти помилку, відформатувати, стиснути", "Find the error, format, minify", "Найти ошибку, отформатировать, сжать"],
    },
    {
        path: "/code-tools/css",
        icon: Paintbrush,
        title: ["Стиснення CSS", "CSS minifier", "Сжатие CSS"],
        hint: ["Отримати .min.css або відформатувати код", "Get a .min.css or format the code", "Получить .min.css или отформатировать код"],
    },
    {
        path: "/code-tools/svg",
        icon: Shapes,
        title: ["Перегляд SVG і збереження в PNG", "SVG viewer and SVG to PNG", "Просмотр SVG и сохранение в PNG"],
        hint: ["Почистити код, зберегти як PNG, WebP чи ICO", "Clean up the code, save as PNG, WebP or ICO", "Почистить код, сохранить как PNG, WebP или ICO"],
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
        hint: ["Дані, термін дії та підпис токена", "A token’s claims, expiry and signature", "Данные, срок действия и подпись токена"],
    },
    {
        path: "/code-tools/regex",
        icon: Regex,
        title: ["Перевірка регулярних виразів", "Regex tester", "Проверка регулярных выражений"],
        hint: ["Збіги видно одразу, шаблон пояснено простими словами", "Live matches, explained in plain words", "Совпадения видны сразу, шаблон объяснён простыми словами"],
    },
    {
        path: "/code-tools/diff",
        icon: GitCompare,
        title: ["Порівняння текстів", "Diff checker", "Сравнение текстов"],
        hint: ["Два тексти поруч, зміни підсвічено", "Two texts side by side, changes highlighted", "Два текста рядом, изменения подсвечены"],
    },
];
