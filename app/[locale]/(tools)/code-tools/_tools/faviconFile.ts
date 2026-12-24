"use client";

import { createStore } from "@/lib/store";

/** The picture for the favicon tool; files can't be kept with texts. */
export const faviconFile = createStore<{ file: File | null }>({ file: null });

export const setPendingFavicon = (file: File | null) => faviconFile.set({ file });
