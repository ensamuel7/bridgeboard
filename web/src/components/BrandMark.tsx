import { useId } from "react";
import { cn } from "@/lib/utils";

// Two arches on one deck: a small viaduct, and on its side the B of BridgeBoard.
export const ARCHES = "M8 26.5 A8 8 0 0 1 24 26.5 A8 8 0 0 1 40 26.5";

type Variant = "light" | "dark" | "inverse" | "glyph";

const tiles: Record<Exclude<Variant, "glyph">, { from: string; to: string; arch: string }> = {
  light: { from: "#3a66f2", to: "#2447cc", arch: "#ffffff" },
  dark: { from: "#5c7dff", to: "#3f61f0", arch: "#ffffff" },
  inverse: { from: "#ffffff", to: "#eef2ff", arch: "#2f5bea" },
};

interface BrandMarkProps {
  size?: number;
  variant?: Variant;
  className?: string;
  title?: string;
}

export function BrandMark({ size = 32, variant = "light", className, title }: BrandMarkProps) {
  const id = useId();
  const label = title ? { role: "img", "aria-label": title } : { "aria-hidden": true };

  if (variant === "glyph") {
    return (
      <svg viewBox="4 15.5 40 15" width={size} height={(size * 15) / 40} className={className} {...label}>
        <path d={ARCHES} fill="none" stroke="currentColor" strokeWidth={3.6} />
        <rect x={5} y={26} width={38} height={3.4} rx={1.7} fill="#f5a524" />
      </svg>
    );
  }

  const tile = tiles[variant];

  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={cn("shrink-0", className)} {...label}>
      <defs>
        <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tile.from} />
          <stop offset="1" stopColor={tile.to} />
        </linearGradient>
      </defs>
      <rect width={48} height={48} rx={13} fill={`url(#${id}-tile)`} />
      {variant !== "inverse" ? <rect x={0.75} y={0.75} width={46.5} height={46.5} rx={12.25} fill="none" stroke="#ffffff" strokeOpacity={0.14} strokeWidth={1.5} /> : null}
      <path d={ARCHES} fill="none" stroke={tile.arch} strokeWidth={3.6} />
      <rect x={5} y={26} width={38} height={3.4} rx={1.7} fill="#f5a524" />
    </svg>
  );
}

interface LockupProps {
  size?: number;
  variant?: Exclude<Variant, "glyph">;
  className?: string;
  textClassName?: string;
}

// The mark beside the wordmark, for the login screen and anywhere the name needs saying.
export function BrandLockup({ size = 28, variant = "light", className, textClassName }: LockupProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark size={size} variant={variant} />
      <span className={cn("font-semibold tracking-[-0.02em]", textClassName)} style={{ fontSize: size * 0.64 }}>
        BridgeBoard
      </span>
    </span>
  );
}
