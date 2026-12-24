"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { Toggle } from "@/components/hud";
import { shellMessages } from "@/lib/i18n/shell";
import type { ComponentProps } from "react";

/** A toggle with the usual "on" and "off". */
export function Switch(props: Omit<ComponentProps<typeof Toggle>, "onLabel" | "offLabel">) {
    const t = useText(shellMessages);
    return <Toggle {...props} onLabel={t.on} offLabel={t.off} />;
}
