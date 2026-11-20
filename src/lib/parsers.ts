export interface ParsedChannel {
  name: string;
  logoUrl: string | null;
  category: string;
  streamUrl: string;
  epgChannelId: string | null;
  language: string | null;
  quality: string;
}

export interface ParsedEpisode {
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  synopsis: string | null;
  durationSeconds: number;
  streamUrl: string;
  thumbnailUrl: string | null;
}

export interface ParsedVodItem {
  type: "movie" | "series";
  section: "movies" | "series" | "sports" | "kids";
  title: string;
  synopsis: string | null;
  year: number | null;
  genre: string | null;
  quality: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  streamUrl: string | null;
  durationSeconds: number;
  audioTracks: Array<{ label: string; lang: string; url?: string }>;
  subtitleTracks: Array<{ label: string; lang: string; url: string }>;
  isFeatured: boolean;
  episodes?: ParsedEpisode[];
}

export interface ParsedEpgProgram {
  epgChannelId: string;
  title: string;
  description: string | null;
  category: string | null;
  startTime: Date;
  endTime: Date;
}

export interface ParsedCatalogResult {
  channels: ParsedChannel[];
  vodItems: ParsedVodItem[];
  epgPrograms: ParsedEpgProgram[];
}

function extractAttr(line: string, attr: string): string | null {
  const regex = new RegExp(`${attr}=["']([^"']*)["']`, "i");
  const match = line.match(regex);
  return match && match[1].trim() ? match[1].trim() : null;
}

function detectQuality(name: string, group: string | null): string {
  const combined = `${name} ${group || ""}`.toUpperCase();
  if (combined.includes("4K") || combined.includes("UHD")) return "4K";
  if (combined.includes("FHD") || combined.includes("1080")) return "1080p";
  if (combined.includes("HD") || combined.includes("720")) return "720p";
  if (combined.includes("SD") || combined.includes("480")) return "480p";
  return "HD";
}

function normalizeChannelCategory(group: string | null): string {
  if (!group) return "Entretenimiento";
  const g = group.toLowerCase();
  if (g.includes("sport") || g.includes("deport") || g.includes("futbol") || g.includes("fútbol")) {
    return "Deportes";
  }
  if (g.includes("news") || g.includes("notic")) return "Noticias";
  if (g.includes("movie") || g.includes("pelic") || g.includes("pelíc") || g.includes("cine")) {
    return "Películas";
  }
  if (g.includes("music") || g.includes("músic")) return "Música";
  if (g.includes("kid") || g.includes("infant") || g.includes("niñ") || g.includes("anim")) {
    return "Infantil";
  }
  if (g.includes("internac") || g.includes("world") || g.includes("global")) {
    return "Internacionales";
  }
  return group.trim() || "Entretenimiento";
}

export function parseM3U(
  content: string,
  targetMode: "auto" | "live" | "movies" | "series" = "auto"
): ParsedCatalogResult {
  const lines = content.split(/\r?\n/);
  const channels: ParsedChannel[] = [];
  const vodItems: ParsedVodItem[] = [];
  // O(1) series lookup avoids quadratic scans on large episode playlists.
  const seriesByTitle = new Map<string, ParsedVodItem>();

  let currentExtInf: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith("#EXTINF:")) {
      currentExtInf = line;
      continue;
    }

    if (line.startsWith("#")) {
      continue;
    }

    // It's a stream URL line
    if (/^https?:\/\//i.test(line)) {
      const extInf = currentExtInf || "";
      currentExtInf = null;

      const commaIdx = extInf.lastIndexOf(",");
      const rawTitle =
        commaIdx !== -1 ? extInf.slice(commaIdx + 1).trim() : "Canal sin nombre";
      const tvgName = extractAttr(extInf, "tvg-name");
      const name = rawTitle || tvgName || "Fuente multimedia";
      const logoUrl = extractAttr(extInf, "tvg-logo");
      const groupTitle = extractAttr(extInf, "group-title");
      const epgId = extractAttr(extInf, "tvg-id");
      const language = extractAttr(extInf, "tvg-language");
      const quality = detectQuality(name, groupTitle);

      const lowerUrl = line.toLowerCase();
      const lowerGroup = (groupTitle || "").toLowerCase();

      const looksLikeMovie =
        targetMode === "movies" ||
        (targetMode === "auto" &&
          (/\.(mp4|mkv|avi|mov)(\?|$)/i.test(lowerUrl) ||
            lowerGroup.includes("vod") ||
            lowerGroup.includes("pelic") ||
            lowerGroup.includes("pelíc") ||
            lowerGroup.includes("movie")));

      const looksLikeSeries =
        targetMode === "series" ||
        (targetMode === "auto" &&
          (lowerGroup.includes("serie") || /S\d{1,2}E\d{1,2}/i.test(name)));

      if (looksLikeSeries) {
        const epMatch = name.match(/^(.*?)\s*S(\d{1,2})E(\d{1,2})(.*)$/i);
        const seriesTitle = epMatch ? epMatch[1].trim() || name : name;
        const seasonNum = epMatch ? parseInt(epMatch[2], 10) : 1;
        const epNum = epMatch ? parseInt(epMatch[3], 10) : 1;
        const epTitle =
          epMatch && epMatch[4].trim()
            ? epMatch[4].replace(/^[\s\-:]+/, "").trim()
            : `Episodio ${epNum}`;

        const seriesKey = seriesTitle.toLocaleLowerCase();
        let existingSeries = seriesByTitle.get(seriesKey);

        if (!existingSeries) {
          existingSeries = {
            type: "series",
            section:
              lowerGroup.includes("kid") || lowerGroup.includes("infant")
                ? "kids"
                : "series",
            title: seriesTitle,
            synopsis: null,
            year: null,
            genre: groupTitle || "Series",
            quality,
            posterUrl: logoUrl,
            backdropUrl: logoUrl,
            streamUrl: null,
            durationSeconds: 0,
            audioTracks: [],
            subtitleTracks: [],
            isFeatured: false,
            episodes: [],
          };
          vodItems.push(existingSeries);
          seriesByTitle.set(seriesKey, existingSeries);
        }

        existingSeries.episodes = existingSeries.episodes || [];
        existingSeries.episodes.push({
          seasonNumber: seasonNum,
          episodeNumber: epNum,
          title: epTitle,
          synopsis: null,
          durationSeconds: 0,
          streamUrl: line,
          thumbnailUrl: logoUrl,
        });
      } else if (looksLikeMovie) {
        const isKids =
          lowerGroup.includes("kid") || lowerGroup.includes("infant");
        const isSports =
          lowerGroup.includes("sport") || lowerGroup.includes("deport");

        vodItems.push({
          type: "movie",
          section: isKids ? "kids" : isSports ? "sports" : "movies",
          title: name,
          synopsis: null,
          year: null,
          genre: groupTitle || "Cine",
          quality,
          posterUrl: logoUrl,
          backdropUrl: logoUrl,
          streamUrl: line,
          durationSeconds: 0,
          audioTracks: [],
          subtitleTracks: [],
          isFeatured: false,
        });
      } else {
        channels.push({
          name,
          logoUrl,
          category: normalizeChannelCategory(groupTitle),
          streamUrl: line,
          epgChannelId: epgId,
          language,
          quality,
        });
      }
    } else {
      currentExtInf = null;
    }
  }

  return { channels, vodItems, epgPrograms: [] };
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function parseXmlTvDate(raw: string): Date | null {
  // Format: YYYYMMDDHHMMSS +0000 or YYYYMMDDHHMMSS
  const cleaned = raw.trim();
  const match = cleaned.match(
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{4}))?/
  );
  if (!match) {
    const parsed = new Date(cleaned);
    return isNaN(parsed.getTime()) ? null : parsed;
  }
  const [, y, m, d, hh, mm, ss, tz] = match;
  const isoTz = tz ? `${tz.slice(0, 3)}:${tz.slice(3)}` : "Z";
  const iso = `${y}-${m}-${d}T${hh}:${mm}:${ss}${isoTz}`;
  const date = new Date(iso);
  return isNaN(date.getTime()) ? null : date;
}

export function parseXMLTV(xmlContent: string): ParsedEpgProgram[] {
  const programs: ParsedEpgProgram[] = [];
  const progRegex = /<programme\b([^>]*)>([\s\S]*?)<\/programme>/gi;
  let match: RegExpExecArray | null;

  while ((match = progRegex.exec(xmlContent)) !== null) {
    const attrs = match[1];
    const body = match[2];

    const startMatch = attrs.match(/start=["']([^"']+)["']/i);
    const stopMatch = attrs.match(/stop=["']([^"']+)["']/i);
    const chanMatch = attrs.match(/channel=["']([^"']+)["']/i);

    if (!startMatch || !stopMatch || !chanMatch) continue;

    const startTime = parseXmlTvDate(startMatch[1]);
    const endTime = parseXmlTvDate(stopMatch[1]);
    if (!startTime || !endTime) continue;

    const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = body.match(/<desc[^>]*>([\s\S]*?)<\/desc>/i);
    const catMatch = body.match(/<category[^>]*>([\s\S]*?)<\/category>/i);

    const title = titleMatch
      ? decodeXmlEntities(titleMatch[1].replace(/<[^>]+>/g, "").trim())
      : "Programa";

    programs.push({
      epgChannelId: decodeXmlEntities(chanMatch[1].trim()),
      title,
      description: descMatch
        ? decodeXmlEntities(descMatch[1].replace(/<[^>]+>/g, "").trim())
        : null,
      category: catMatch
        ? decodeXmlEntities(catMatch[1].replace(/<[^>]+>/g, "").trim())
        : null,
      startTime,
      endTime,
    });
  }

  return programs;
}

export function parseJSONCatalog(jsonInput: unknown): ParsedCatalogResult {
  const result: ParsedCatalogResult = {
    channels: [],
    vodItems: [],
    epgPrograms: [],
  };

  if (!jsonInput || typeof jsonInput !== "object") {
    return result;
  }

  const obj = jsonInput as Record<string, unknown>;

  if (Array.isArray(obj.channels)) {
    for (const c of obj.channels) {
      if (!c || typeof c !== "object") continue;
      const ch = c as Record<string, unknown>;
      if (typeof ch.name !== "string" || typeof ch.streamUrl !== "string") continue;
      result.channels.push({
        name: ch.name.trim(),
        logoUrl: typeof ch.logoUrl === "string" ? ch.logoUrl.trim() : null,
        category:
          typeof ch.category === "string"
            ? normalizeChannelCategory(ch.category)
            : "Entretenimiento",
        streamUrl: ch.streamUrl.trim(),
        epgChannelId:
          typeof ch.epgChannelId === "string" ? ch.epgChannelId.trim() : null,
        language: typeof ch.language === "string" ? ch.language.trim() : "es",
        quality: typeof ch.quality === "string" ? ch.quality.trim() : "HD",
      });
    }
  }

  const vodArray = Array.isArray(obj.vod)
    ? obj.vod
    : Array.isArray(obj.vodItems)
    ? obj.vodItems
    : [];

  for (const v of vodArray) {
    if (!v || typeof v !== "object") continue;
    const item = v as Record<string, unknown>;
    if (typeof item.title !== "string") continue;

    const itemType = item.type === "series" ? "series" : "movie";
    const sectionRaw =
      typeof item.section === "string" ? item.section.toLowerCase() : "";
    const section: "movies" | "series" | "sports" | "kids" =
      sectionRaw === "sports" || sectionRaw === "deportes"
        ? "sports"
        : sectionRaw === "kids" || sectionRaw === "infantil"
        ? "kids"
        : itemType === "series"
        ? "series"
        : "movies";

    const episodes: ParsedEpisode[] = [];
    if (Array.isArray(item.episodes)) {
      for (const ep of item.episodes) {
        if (!ep || typeof ep !== "object") continue;
        const e = ep as Record<string, unknown>;
        if (typeof e.streamUrl !== "string" || typeof e.title !== "string") continue;
        episodes.push({
          seasonNumber: Number(e.seasonNumber) || 1,
          episodeNumber: Number(e.episodeNumber) || 1,
          title: e.title.trim(),
          synopsis: typeof e.synopsis === "string" ? e.synopsis.trim() : null,
          durationSeconds: Number(e.durationSeconds) || 0,
          streamUrl: e.streamUrl.trim(),
          thumbnailUrl:
            typeof e.thumbnailUrl === "string" ? e.thumbnailUrl.trim() : null,
        });
      }
    }

    if (itemType === "movie" && typeof item.streamUrl !== "string") {
      continue;
    }

    result.vodItems.push({
      type: itemType,
      section,
      title: item.title.trim(),
      synopsis: typeof item.synopsis === "string" ? item.synopsis.trim() : null,
      year: item.year ? Number(item.year) : null,
      genre: typeof item.genre === "string" ? item.genre.trim() : null,
      quality: typeof item.quality === "string" ? item.quality.trim() : "HD",
      posterUrl: typeof item.posterUrl === "string" ? item.posterUrl.trim() : null,
      backdropUrl:
        typeof item.backdropUrl === "string" ? item.backdropUrl.trim() : null,
      streamUrl: typeof item.streamUrl === "string" ? item.streamUrl.trim() : null,
      durationSeconds: Number(item.durationSeconds) || 0,
      audioTracks: Array.isArray(item.audioTracks)
        ? (item.audioTracks as Array<{ label: string; lang: string; url?: string }>)
        : [],
      subtitleTracks: Array.isArray(item.subtitleTracks)
        ? (item.subtitleTracks as Array<{ label: string; lang: string; url: string }>)
        : [],
      isFeatured: Boolean(item.isFeatured),
      episodes,
    });
  }

  const epgArray = Array.isArray(obj.epg)
    ? obj.epg
    : Array.isArray(obj.epgPrograms)
    ? obj.epgPrograms
    : [];

  for (const p of epgArray) {
    if (!p || typeof p !== "object") continue;
    const prog = p as Record<string, unknown>;
    if (
      typeof prog.epgChannelId !== "string" ||
      typeof prog.title !== "string" ||
      typeof prog.startTime !== "string" ||
      typeof prog.endTime !== "string"
    ) {
      continue;
    }
    const start = new Date(prog.startTime);
    const end = new Date(prog.endTime);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) continue;

    result.epgPrograms.push({
      epgChannelId: prog.epgChannelId.trim(),
      title: prog.title.trim(),
      description:
        typeof prog.description === "string" ? prog.description.trim() : null,
      category: typeof prog.category === "string" ? prog.category.trim() : null,
      startTime: start,
      endTime: end,
    });
  }

  return result;
}
