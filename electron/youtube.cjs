const https = require('https');

const MAX_RESPONSE_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

const FALLBACK_VIDEOS = [
  {
    id: 'aqz-KE-bpKQ',
    title: 'Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film',
    channel: 'Blender',
    thumbnail: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg',
    duration: '10:35',
    views: '25M views',
    publishedAt: 'Blender Open Movie',
    isLive: false,
  },
  {
    id: 'eRsGyueVLvQ',
    title: 'Sintel - Third Open Movie by Blender Foundation',
    channel: 'Blender',
    thumbnail: 'https://i.ytimg.com/vi/eRsGyueVLvQ/hqdefault.jpg',
    duration: '14:48',
    views: '7.5M views',
    publishedAt: 'Blender Open Movie',
    isLive: false,
  },
  {
    id: 'R6MlUcmOul8',
    title: 'Tears of Steel - Blender VFX Open Movie',
    channel: 'Blender',
    thumbnail: 'https://i.ytimg.com/vi/R6MlUcmOul8/hqdefault.jpg',
    duration: '12:14',
    views: '2.1M views',
    publishedAt: 'Blender Open Movie',
    isLive: false,
  },
  {
    id: 'jfKfPfyJRdk',
    title: 'lofi hip hop radio - beats to relax/study to',
    channel: 'Lofi Girl',
    thumbnail: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg',
    duration: 'LIVE',
    views: 'Live',
    publishedAt: 'Streaming now',
    isLive: true,
  },
  {
    id: 'n61ULEU7CO0',
    title: 'Best of lofi hip hop 2021 - beats to relax/study to',
    channel: 'Lofi Girl',
    thumbnail: 'https://i.ytimg.com/vi/n61ULEU7CO0/hqdefault.jpg',
    duration: '6:10:58',
    views: '59M views',
    publishedAt: 'Music',
    isLive: false,
  },
  {
    id: 'LXb3EKWsInQ',
    title: 'COSTA RICA IN 4K 60fps HDR (ULTRA HD)',
    channel: 'Jacob + Katie Schwarz',
    thumbnail: 'https://i.ytimg.com/vi/LXb3EKWsInQ/hqdefault.jpg',
    duration: '5:14',
    views: '160M views',
    publishedAt: '4K Nature',
    isLive: false,
  },
  {
    id: 'dQw4w9WgXcQ',
    title: 'Rick Astley - Never Gonna Give You Up (Official Music Video)',
    channel: 'Rick Astley',
    thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    duration: '3:33',
    views: '1.6B views',
    publishedAt: 'Music',
    isLive: false,
  },
  {
    id: 'uD4izuDMUQA',
    title: 'TIMELAPSE OF THE FUTURE: A Journey to the End of Time (4K)',
    channel: 'melodysheep',
    thumbnail: 'https://i.ytimg.com/vi/uD4izuDMUQA/hqdefault.jpg',
    duration: '29:21',
    views: '105M views',
    publishedAt: 'Science',
    isLive: false,
  },
];

function httpsGetText(url, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 5) {
      reject(new Error('Too many redirects'));
      return;
    }

    const req = https.get(
      url,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
          Cookie: 'CONSENT=YES+cb',
        },
        timeout: 10000,
      },
      (res) => {
        if (
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          const nextUrl = res.headers.location.startsWith('http')
            ? res.headers.location
            : `https://www.youtube.com${res.headers.location}`;
          httpsGetText(nextUrl, redirectCount + 1).then(resolve, reject);
          return;
        }

        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`YouTube returned HTTP ${res.statusCode}`));
          return;
        }

        const chunks = [];
        let totalBytes = 0;
        res.on('data', (chunk) => {
          totalBytes += chunk.length;
          if (totalBytes > MAX_RESPONSE_BYTES) {
            req.destroy(new Error('YouTube response exceeded size limit'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      }
    );

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('YouTube request timed out'));
    });
  });
}

function extractJsonObjectAt(text, startIndex) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startIndex; i < text.length; i += 1) {
    const ch = text[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return text.slice(startIndex, i + 1);
      }
    }
  }
  return null;
}

function extractInitialData(html) {
  const markers = [
    /var\s+ytInitialData\s*=\s*/,
    /window\["ytInitialData"\]\s*=\s*/,
    /ytInitialData\s*=\s*/,
  ];

  for (const marker of markers) {
    const match = marker.exec(html);
    if (!match) continue;

    const jsonStart = html.indexOf('{', match.index + match[0].length);
    if (jsonStart === -1) continue;

    const jsonText = extractJsonObjectAt(html, jsonStart);
    if (jsonText) {
      return JSON.parse(jsonText);
    }
  }
  return null;
}

function readText(node) {
  if (!node) return '';
  if (typeof node.simpleText === 'string') return node.simpleText;
  if (Array.isArray(node.runs)) {
    return node.runs.map((r) => r.text || '').join('');
  }
  return '';
}

function parseVideoRenderer(v) {
  if (!v || !v.videoId) return null;

  const thumbs = (v.thumbnail && v.thumbnail.thumbnails) || [];
  const bestThumb =
    thumbs[thumbs.length - 1]?.url ||
    `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`;

  const duration = readText(v.lengthText);
  const isLive =
    !duration &&
    Array.isArray(v.badges) &&
    v.badges.some(
      (b) =>
        b.metadataBadgeRenderer &&
        b.metadataBadgeRenderer.style === 'BADGE_STYLE_TYPE_LIVE_NOW'
    );

  const views =
    readText(v.shortViewCountText) || readText(v.viewCountText) || '';

  return {
    id: v.videoId,
    title: readText(v.title) || 'Untitled Video',
    channel:
      readText(v.ownerText) ||
      readText(v.longBylineText) ||
      readText(v.shortBylineText) ||
      'YouTube Channel',
    thumbnail: bestThumb.startsWith('//') ? `https:${bestThumb}` : bestThumb,
    duration: isLive ? 'LIVE' : duration || '',
    views,
    publishedAt: readText(v.publishedTimeText) || '',
    isLive,
  };
}

function parseSearchVideos(data) {
  const results = [];
  const seen = new Set();

  const sections =
    data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
      ?.sectionListRenderer?.contents || [];

  for (const section of sections) {
    const items = section?.itemSectionRenderer?.contents || [];
    for (const item of items) {
      const video = parseVideoRenderer(item.videoRenderer);
      if (video && !seen.has(video.id)) {
        seen.add(video.id);
        results.push(video);
      }
    }
  }

  return results;
}

function filterFallback(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return FALLBACK_VIDEOS;
  const matched = FALLBACK_VIDEOS.filter(
    (v) =>
      v.title.toLowerCase().includes(q) ||
      v.channel.toLowerCase().includes(q) ||
      v.publishedAt.toLowerCase().includes(q)
  );
  return matched.length > 0 ? matched : FALLBACK_VIDEOS;
}

async function searchYouTube(query) {
  const trimmed = (query || '').trim();
  const effectiveQuery = trimmed || '4k nature documentary blender short film';

  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(
      effectiveQuery
    )}`;
    const html = await httpsGetText(url);
    const data = extractInitialData(html);
    if (!data) {
      throw new Error('Could not parse YouTube search payload');
    }

    const videos = parseSearchVideos(data);
    if (videos.length === 0) {
      throw new Error('No video results parsed from YouTube');
    }

    return {
      source: 'youtube',
      query: trimmed,
      videos: videos.slice(0, 24),
    };
  } catch (err) {
    console.warn('[youtube] Live search failed, using fallback:', err.message);
    return {
      source: 'fallback',
      query: trimmed,
      error: err.message,
      videos: filterFallback(trimmed),
    };
  }
}

module.exports = {
  searchYouTube,
  FALLBACK_VIDEOS,
};
