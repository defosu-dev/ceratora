"use client";

import { Field } from "@/components/hud";
import { imageMessages } from "@/lib/i18n/image";
import { cn } from "@/lib/utils";
import { Pipette } from "lucide-react";
import { useState } from "react";
import { useText } from "./useText";

const SWATCHES = ["#ff5b1f", "#ffffff", "#111318", "#46c58a", "#3b82f6", "#eab308"];

export function ColorPicker({
    value,
    onChange,
    label,
}: {
    value: string;
    onChange: (color: string) => void;
    label: string;
}) {
    const t = useText(imageMessages);
    const [draft, setDraft] = useState<string | null>(null);
    return (
        <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((color) => (
                <button
                    key={color}
                    type="button"
                    aria-label={`${label}: ${color}`}
                    aria-pressed={value === color}
                    onClick={() => onChange(color)}
                    className={cn(
                        "size-6.5 rounded-sm border",
                        value === color ? "border-tx outline outline-tx" : "border-line-3",
                    )}
                    style={{ backgroundColor: color }}
                />
            ))}
            <label
                title={t.ownColor}
                className="relative flex size-6.5 cursor-pointer items-center justify-center rounded-sm border border-line-3 text-tx-2 focus-within:outline focus-within:outline-acc hover:text-tx"
            >
                <Pipette className="size-3.5" />
                <input
                    type="color"
                    aria-label={t.ownColor}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="absolute inset-0 cursor-pointer opacity-0"
                />
            </label>
            <Field
                label={`${label}, HEX`}
                value={draft ?? value.toUpperCase()}
                onChange={(e) => {
                    const text = e.target.value.trim();
                    setDraft(text);
                    const hex = /^#?([\da-f]{6})$/i.exec(text)?.[1];
                    if (hex) onChange(`#${hex.toLowerCase()}`);
                }}
                onBlur={() => setDraft(null)}
                className="h-7 w-24 flex-1"
            />
        </div>
    );
}
