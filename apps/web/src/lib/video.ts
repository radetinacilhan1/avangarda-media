function isValidYouTubeId(value?: string | null) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{11}$/.test(value.trim());
}

export function getYouTubeVideoId(value?: string | null, explicitId?: string | null) {
  if (isValidYouTubeId(explicitId)) {
    return explicitId!.trim();
  }

  if (!value) return null;

  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port) return null;
    const path = url.pathname.replace(/\/$/, "");
    let id: string | null | undefined;
    if (host === "youtu.be" || host === "www.youtu.be") id = path.slice(1);
    else if (/^(?:(?:www|m|music)\.)?youtube(?:-nocookie)?\.com$/.test(host)) {
      id = path === "/watch" ? url.searchParams.get("v") : /^\/(?:embed|shorts|live)\/([^/]+)$/.exec(path)?.[1];
    }

    if (!isValidYouTubeId(id)) return null;
    return id || null;
  } catch {
    return null;
  }
}

function startTime(value?: string | null) {
  if (!value) return 0;
  try {
    const url = new URL(value);
    const raw = url.searchParams.get("start") || url.searchParams.get("t") || new URLSearchParams(url.hash.slice(1)).get("t") || "";
    const parts = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i.exec(raw);
    const seconds = parts ? Number(parts[1] || 0) * 3600 + Number(parts[2] || 0) * 60 + Number(parts[3] || 0) : 0;
    return Number.isSafeInteger(seconds) ? seconds : 0;
  } catch { return 0; }
}

type VideoVariant = "hero" | "article" | "documentary";

type YouTubeEmbedOptions = {
  autoplay?: boolean;
  explicitId?: string | null;
};

export function getYouTubeEmbedUrl(
  value?: string | null,
  variant: VideoVariant = "article",
  options: YouTubeEmbedOptions = {}
) {
  const id = getYouTubeVideoId(value, options.explicitId);
  if (!id) return null;

  const embed = new URL(`https://www.youtube.com/embed/${id}`);
  const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  embed.searchParams.set("autoplay", options.autoplay === false ? "0" : "1");
  embed.searchParams.set("mute", "1");
  embed.searchParams.set("playsinline", "1");
  embed.searchParams.set("rel", "0");
  embed.searchParams.set("modestbranding", "1");
  embed.searchParams.set("playlist", id);
  embed.searchParams.set("enablejsapi", "1");
  embed.searchParams.set("origin", siteOrigin);
  const start = startTime(value);
  if (start) embed.searchParams.set("start", String(start));

  if (variant === "hero") {
    embed.searchParams.set("controls", "0");
    embed.searchParams.set("loop", "1");
    embed.searchParams.set("showinfo", "0");
    embed.searchParams.set("iv_load_policy", "3");
    embed.searchParams.set("disablekb", "1");
  } else {
    embed.searchParams.set("controls", "1");
  }

  return embed.toString();
}

export function getYouTubeWatchUrl(value?: string | null, explicitId?: string | null) {
  const id = getYouTubeVideoId(value, explicitId);
  if (!id) return null;
  const start = startTime(value);
  return "https://www.youtube.com/watch?v=" + id + (start ? "&t=" + start : "");
}

/** An explicit null from the new CMS is intentional, including opt-out. */
export function homepageVideoUrl(article: {
  videoEmbedUrl?: string;
  homepageVideo?: Partial<Record<string, string | null>>;
  hideHomepageVideo?: boolean;
}, lang: string) {
  if (article.hideHomepageVideo) return null;
  const videos = article.homepageVideo;
  const source = videos && Object.prototype.hasOwnProperty.call(videos, lang) ? videos[lang] : article.videoEmbedUrl;
  return getYouTubeWatchUrl(source);
}

export function getYouTubeThumbnailUrl(value?: string | null, explicitId?: string | null) {
  const id = getYouTubeVideoId(value, explicitId);
  if (!id) return null;
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
