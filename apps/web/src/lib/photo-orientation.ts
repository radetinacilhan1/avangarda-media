/** A placement belongs to one editorial record, never to the shared upload. */
export type PhotoPlacement = { width?: number; height?: number; rotation?: number };

export function photoRotation(value: unknown) {
  return value === 90 || value === 180 || value === 270 ? value : 0;
}

export function coverPlacement(article: { cover?: unknown; coverMeta?: unknown }): PhotoPlacement {
  const media = article.cover as PhotoPlacement | undefined;
  const meta = article.coverMeta as PhotoPlacement | undefined;
  return { width: media?.width, height: media?.height, rotation: photoRotation(meta?.rotation) };
}

/** The source dimensions remain unchanged on the img. Only its frame swaps axes. */
export function displayedRatio(photo?: PhotoPlacement) {
  const { width, height, rotation } = photo || {};
  if (!width || !height || width < 1 || height < 1 || !Number.isFinite(width) || !Number.isFinite(height)) return undefined;
  return rotation === 90 || rotation === 270 ? height / width : width / height;
}

/** Social crawlers cannot apply the site's CSS. Rotate before an existing OG crop. */
export function orientShareImage(src: string, rotation: unknown) {
  const turn = photoRotation(rotation);
  if (!turn) return src;
  try {
    const url = new URL(src);
    if (url.hostname !== "res.cloudinary.com" || !url.pathname.includes("/image/upload/")) return src;
    url.pathname = url.pathname.replace("/image/upload/", `/image/upload/a_${turn}/`);
    return url.toString();
  } catch {
    return src;
  }
}
