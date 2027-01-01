// lib/site.ts

export const SITE_NAME = "Ceratora";

/** The text for an image, with the name of the site for image search. */
export const getAlt = (text: string) => `${text} · ${SITE_NAME}`;
