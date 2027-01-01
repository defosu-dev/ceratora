/**
 * The photos on the home page. Ceratora made every .webp itself: the Web
 * recipe, up to 1600 px for the hero and 1200 px for the rest.
 * The sizes are those of the real files, in bytes.
 */
export const HERO = { src: "/home/hero.webp", original: "/home/hero-original.webp", before: 1_914_936, after: 35_602 };

export const BATCH = [
    { name: "helmet", before: 1_914_936, after: 35_506 },
    { name: "product", before: 1_708_079, after: 35_474 },
    { name: "street", before: 3_351_850, after: 35_994 },
    { name: "keycaps", before: 2_810_989, after: 34_812 },
] as const;

export const BATCH_BEFORE = BATCH.reduce((sum, { before }) => sum + before, 0);
export const BATCH_AFTER = BATCH.reduce((sum, { after }) => sum + after, 0);
