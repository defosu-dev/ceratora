/**
 * The photos on the home page. Ceratora made every .webp itself: the Web
 * recipe, up to 1600 px for the hero and 1200 px for the rest.
 * The sizes are those of the real files, in bytes.
 */
export const HERO = { src: "/home/hero.webp", original: "/home/hero-original.webp", before: 1_868_949, after: 35_804 };

export const BATCH = [
    { name: "vase", before: 1_868_949, after: 35_604 },
    { name: "product", before: 1_868_031, after: 35_500 },
    { name: "studio", before: 2_356_949, after: 35_824 },
    { name: "bowls", before: 3_633_014, after: 35_466 },
];

export const BATCH_BEFORE = BATCH.reduce((sum, { before }) => sum + before, 0);
export const BATCH_AFTER = BATCH.reduce((sum, { after }) => sum + after, 0);
