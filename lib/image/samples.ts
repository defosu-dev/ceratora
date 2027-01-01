/** Photos for those who have none at hand. `/home` has a small copy of each. */
export const SAMPLES = ["product", "helmet", "street", "keycaps"] as const;
export type Sample = (typeof SAMPLES)[number];

export const getSampleThumbnail = (name: Sample) => `/home/${name}.webp`;

export async function getSample(name: Sample): Promise<File> {
    const response = await fetch(`/samples/${name}.jpg`);
    if (!response.ok) throw new Error(`No sample: ${response.status}`);
    return new File([await response.blob()], `${name}.jpg`, { type: "image/jpeg" });
}
