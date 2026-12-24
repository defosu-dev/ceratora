type IconProps = { className?: string };

const SIDE = 18;

/** A frame with the given width to height ratio. */
export const ratioIcon = (ratio: number) =>
    function RatioIcon({ className }: IconProps) {
        const width = ratio >= 1 ? SIDE : SIDE * ratio;
        const height = ratio >= 1 ? SIDE / ratio : SIDE;
        return (
            <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2}>
                <rect x={12 - width / 2} y={12 - height / 2} width={width} height={height} rx={1} />
            </svg>
        );
    };

/** The top left corner of a picture; `part` is how round it is, 0 to 1. */
export const cornerIcon = (part: number) =>
    function CornerIcon({ className }: IconProps) {
        const radius = part * 16;
        return (
            <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d={`M4 20V${4 + radius}A${radius} ${radius} 0 0 1 ${4 + radius} 4H20`} />
            </svg>
        );
    };
