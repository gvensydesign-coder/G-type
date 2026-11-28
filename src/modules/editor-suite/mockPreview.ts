import type { CSSProperties } from "react";
import type { EditorParams } from "../../lib/storage";

/** Mock font engine: maps editor params to CSS — not a real font renderer. */
export function previewStyle(params: EditorParams): CSSProperties {
  const skew = params.slant / -10;
  const stretch = params.width / 100;
  const weight = Math.min(900, Math.max(100, params.weight));
  const tracking = `${params.tracking / 1000}em`;
  const size = `${Math.max(12, params.opticalSize * (params.zoom / 100) * 2.2)}px`;
  const blur =
    params.distortion > 0 ? `blur(${params.distortion / 40}px)` : undefined;
  const contrastFilter =
    params.contrast !== 50
      ? `contrast(${0.6 + params.contrast / 100})`
      : undefined;
  const filter = [blur, contrastFilter].filter(Boolean).join(" ") || undefined;

  return {
    fontWeight: weight,
    fontStretch: `${stretch * 100}%`,
    letterSpacing: tracking,
    fontSize: size,
    transform: `skewX(${skew}deg)`,
    filter,
    fontVariationSettings: `'wght' ${weight}, 'wdth' ${params.width}`,
  };
}

export function glyphPreviewStyle(
  params: EditorParams,
  large = true,
): CSSProperties {
  return {
    ...previewStyle(params),
    fontSize: large ? `${Math.round(72 * (params.zoom / 100))}px` : "28px",
    lineHeight: 1,
    transform: `skewX(${params.slant / -10}deg)`,
  };
}
