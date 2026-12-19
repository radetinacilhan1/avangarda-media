import type { ImgHTMLAttributes } from "react";
import { displayedRatio, photoRotation, type PhotoPlacement } from "@/lib/photo-orientation";

type EditorialPhotoProps = ImgHTMLAttributes<HTMLImageElement> & {
  photo?: PhotoPlacement;
  naturalSize?: boolean;
  frameRatio?: number;
};

/** Keep the native image, EXIF handling, source URL, and media protections.
 * Only a manually rotated instance needs a second box for its swapped axes. */
export function EditorialPhoto({ photo, naturalSize, frameRatio, className, style, ...image }: EditorialPhotoProps) {
  const rotation = photoRotation(photo?.rotation);
  const ratio = displayedRatio(photo);
  if (!rotation) {
    // Fill a fixed card only when at least three quarters of the image remain.
    const contain = naturalSize || (ratio && (frameRatio
      ? Math.min(ratio / frameRatio, frameRatio / ratio) < 0.75
      : ratio <= 1 || ratio > 2));
    return <img {...image} className={className} style={contain ? { ...style, objectFit: "contain" } : style} />;
  }
  return (
    <span
      className={className}
      data-photo-turn={rotation}
      style={naturalSize ? { aspectRatio: ratio || 1 } : undefined}
    >
      <img {...image} style={style} />
    </span>
  );
}
