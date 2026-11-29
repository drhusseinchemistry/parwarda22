import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as webPush from 'web-push';
import multer from 'multer';
import zlib from 'zlib';
import crypto from 'crypto';
import { generatePowerPointHtml, type PresentationData } from './slide-template-engine.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEMPLATE_FILE = path.join(__dirname, 'ai-template.json');
const COMMUNITY_POSTS_FILE = path.join(__dirname, 'community-posts.json');
const COMMUNITY_UPLOADS_DIR = path.join(__dirname, 'community-uploads');
const BROADCASTS_FILE = path.join(__dirname, 'broadcasts.json');
const PUSH_SUBSCRIPTIONS_FILE = path.join(__dirname, 'push-subscriptions.json');
const VAPID_KEYS_FILE = path.join(__dirname, 'vapid-keys.json');
const BROADCAST_UPLOADS_DIR = path.join(__dirname, 'broadcast-uploads');
const FLASHCARDS_FILE = path.join(__dirname, 'flashcards.json');
const QUIZZES_FILE = path.join(__dirname, 'quizzes.json');
const MALZAMAS_FILE = path.join(__dirname, 'malzamas.json');
const VIDEOS_FILE = path.join(__dirname, 'videos.json');
const CUSTOM_SECTIONS_FILE = path.join(__dirname, 'custom-sections.json');
const CUSTOM_SECTION_ITEMS_FILE = path.join(__dirname, 'custom-section-items.json');
const LEARNING_TOOLS_FILE = path.join(__dirname, 'learning-tools.json');
const LEARNING_TOOLS_UPLOADS_DIR = path.join(__dirname, 'learning-tools-uploads');

function readJsonStore(filePath: string): any[] {
  try {
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (Array.isArray(data)) return data;
    }
  } catch (e) {}
  return [];
}

function writeJsonStore(filePath: string, data: any[]) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

interface CommunityComment {
  id: string;
  author_id: string;
  author_name: string;
  author_role: string;
  text: string;
  createdAt: number;
}

interface CommunityPost {
  id: string;
  author_id: string;
  author_name: string;
  author_username: string;
  author_role: string;
  lang?: string;
  dialect?: string;
  title: string;
  content: string;
  imageUrl: string;
  link: string;
  status: 'pending' | 'approved' | 'rejected';
  comments: CommunityComment[];
  createdAt: number;
  updatedAt: number;
}

const VALID_SERVER_LANGS = ['ku_ba', 'ku_so', 'ar', 'en', 'syr'] as const;
function normalizeServerLang(raw?: any, fallback = 'ku_ba'): string {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  const low = s.toLowerCase();
  if (low === 'ku_ba' || low === 'badini' || low.includes('بادینی') || low.includes('بهديني')) return 'ku_ba';
  if (low === 'ku_so' || low === 'sorani' || low.includes('سۆرانی') || low.includes('سورانی')) return 'ku_so';
  if (low === 'ar' || low === 'arabic' || low.includes('عەرەبی') || low.includes('عربي') || low.includes('عربى')) return 'ar';
  if (low === 'en' || low === 'english' || low.includes('ئینگلیزی') || low.includes('ئینگلێزی')) return 'en';
  if (low === 'syr' || low === 'syriac' || low.includes('سریانی') || low.includes('سرياني') || low.includes('ܣܘܪܝܝܐ')) return 'syr';
  return (VALID_SERVER_LANGS as readonly string[]).includes(s) ? s : fallback;
}
function serverLangToDialect(lang: string): string {
  const code = normalizeServerLang(lang, 'ku_ba');
  if (code === 'ku_so') return 'سۆرانی';
  if (code === 'ar') return 'عەرەبی';
  if (code === 'en') return 'ئینگلیزی';
  if (code === 'syr') return 'سریانی';
  return 'بادینی';
}

interface AuthorizedImageUser {
  id?: string;
  username: string;
  full_name?: string;
  grantedAt: number;
}

interface CommunityStore {
  authorizedImageUsers: AuthorizedImageUser[];
  posts: CommunityPost[];
}

function readCommunityStore(): CommunityStore {
  try {
    if (fs.existsSync(COMMUNITY_POSTS_FILE)) {
      const raw = JSON.parse(fs.readFileSync(COMMUNITY_POSTS_FILE, 'utf-8'));
      return {
        authorizedImageUsers: Array.isArray(raw.authorizedImageUsers) ? raw.authorizedImageUsers : [],
        posts: Array.isArray(raw.posts) ? raw.posts : []
      };
    }
  } catch (e) {
    console.error('Failed to read community-posts.json:', e);
  }
  return { authorizedImageUsers: [], posts: [] };
}

function writeCommunityStore(store: CommunityStore) {
  fs.writeFileSync(COMMUNITY_POSTS_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function saveBase64PostImage(dataUrl: string, postId: string): string {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return '';
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) return '';
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const base64Data = match[2];
  if (!fs.existsSync(COMMUNITY_UPLOADS_DIR)) {
    fs.mkdirSync(COMMUNITY_UPLOADS_DIR, { recursive: true });
  }
  const fileName = `${postId}.${ext}`;
  const fullPath = path.join(COMMUNITY_UPLOADS_DIR, fileName);
  fs.writeFileSync(fullPath, Buffer.from(base64Data, 'base64'));
  return `/community-uploads/${fileName}`;
}

function isUserAuthorizedForImages(store: CommunityStore, userId: string, username: string): boolean {
  const cleanId = String(userId || '').trim();
  const cleanUsername = String(username || '').trim().toLowerCase();
  return store.authorizedImageUsers.some(u =>
    (cleanId && u.id && String(u.id) === cleanId) ||
    (cleanUsername && u.username && String(u.username).trim().toLowerCase() === cleanUsername)
  );
}

function getAiTemplateConfig() {
  try {
    if (fs.existsSync(TEMPLATE_FILE)) {
      return JSON.parse(fs.readFileSync(TEMPLATE_FILE, 'utf-8'));
    }
  } catch (e) {
    console.error('Failed to read ai-template.json:', e);
  }
  return {
    version: 1,
    themeName: 'Royal Dark Presentation',
    primaryColor: '#00b4d8',
    accentColor: '#7209b7',
    backgroundColor: '#0a0f1d',
    slideBackground: '#131b2e',
    textColor: '#f8fafc',
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    brandingText: 'ماڵپەرێ فەرمی یێ مامۆستایان - وانە و پوختەیا پاوەرپۆینت',
    systemPromptInstructions: 'تۆ مامۆستایەکی شارەزای پرۆگرامی پەروەردەی هەرێمی کوردستانی. وانەکان بە شێوازی سلایدی پاوەرپۆینتی پێشکەوتوو بە زمانی کوردی بە ڕوونی، خاڵبەندی جوان، پێناسە، یاسا و نموونە ئامادە بکە.'
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Shared server-side Gemini AI client (checks optional x-custom-key header, falling back to process.env.GEMINI_API_KEY)
  let cachedAiClient: GoogleGenAI | null = null;
  let cachedServerKey = '';

  function resolveRequestGeminiApiKey(headers?: Record<string, string | string[] | undefined>): string {
    const rawHeader = headers ? headers['x-custom-key'] : undefined;
    const headerVal = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    const customKey = typeof headerVal === 'string' ? headerVal.trim() : '';
    if (customKey && customKey !== 'server-proxy') {
      return customKey;
    }
    return process.env.GEMINI_API_KEY?.trim() || '';
  }

  function getServerAiClient(headers?: Record<string, string | string[] | undefined>): GoogleGenAI {
    const serverKey = process.env.GEMINI_API_KEY?.trim() || '';
    const apiKey = resolveRequestGeminiApiKey(headers);
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured on the server.');
    }
    if (apiKey === serverKey) {
      if (!cachedAiClient || cachedServerKey !== serverKey) {
        cachedServerKey = serverKey;
        cachedAiClient = new GoogleGenAI({
          apiKey: serverKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            }
          }
        });
      }
      return cachedAiClient;
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', server: 'fullstack-express-vite' });
  });

  // Safe PDF proxy for cross-origin PDFs rendered via PDF.js canvas viewer on mobile/Android
  app.get('/api/proxy-pdf', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url parameter' });
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch (e) {
      res.status(400).json({ error: 'Invalid url' });
      return;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      res.status(400).json({ error: 'Unsupported protocol' });
      return;
    }
    const host = parsed.hostname.toLowerCase();
    const isBlockedHost =
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
      /^fc00:|^fe80:/i.test(host);
    if (isBlockedHost) {
      res.status(403).json({ error: 'Blocked host' });
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    try {
      const upstream = await fetch(parsed.toString(), {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'ParwardaPDFProxy/1.0',
          'Accept': 'application/pdf,*/*'
        }
      });
      if (!upstream.ok) {
        res.status(upstream.status).json({ error: `Upstream HTTP ${upstream.status}` });
        return;
      }
      const lenHeader = Number(upstream.headers.get('content-length') || 0);
      if (lenHeader > 55 * 1024 * 1024) {
        res.status(413).json({ error: 'PDF file too large' });
        return;
      }
      const arr = await upstream.arrayBuffer();
      if (arr.byteLength > 55 * 1024 * 1024) {
        res.status(413).json({ error: 'PDF file too large' });
        return;
      }
      const buf = Buffer.from(arr);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch (err: any) {
      res.status(502).json({ error: err?.message || 'Failed to fetch PDF' });
    } finally {
      clearTimeout(timeoutId);
    }
  });

  // Secure YouTube Playlist Extractor (returns all videos with titles & descriptions)
  function extractJsonObjectAfter(html: string, marker: string): any {
    const idx = html.indexOf(marker);
    if (idx === -1) return null;
    const start = html.indexOf('{', idx + marker.length);
    if (start === -1) return null;
    let depth = 0;
    let inStr = false;
    let escaped = false;
    for (let i = start; i < html.length; i++) {
      const ch = html[i];
      if (inStr) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inStr = false;
        }
      } else {
        if (ch === '"') {
          inStr = true;
        } else if (ch === '{') {
          depth++;
        } else if (ch === '}') {
          depth--;
          if (depth === 0) {
            try {
              return JSON.parse(html.slice(start, i + 1));
            } catch (e) {
              return null;
            }
          }
        }
      }
    }
    return null;
  }

  function extractPlaylistIdFromInput(rawInput: string): string {
    const clean = String(rawInput || '').trim();
    if (!clean || clean.length > 1000) return '';
    if (/^[A-Za-z0-9_-]{10,120}$/.test(clean)) {
      return clean;
    }
    let parsed: URL;
    try {
      parsed = new URL(clean);
    } catch (e) {
      return '';
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    const host = parsed.hostname.toLowerCase();
    const allowedHosts = new Set([
      'youtube.com',
      'www.youtube.com',
      'm.youtube.com',
      'music.youtube.com',
      'youtu.be'
    ]);
    if (!allowedHosts.has(host)) return '';
    const listId = String(parsed.searchParams.get('list') || '').trim();
    if (!/^[A-Za-z0-9_-]{10,120}$/.test(listId)) return '';
    return listId;
  }

  function extractTextRuns(node: any): string {
    if (!node) return '';
    if (typeof node === 'string') return node;
    if (typeof node.content === 'string') return node.content;
    if (typeof node.simpleText === 'string') return node.simpleText;
    if (Array.isArray(node.runs)) {
      return node.runs.map((r: any) => String(r?.text || '')).join('');
    }
    return '';
  }

  function collectPlaylistItemsAndContinuation(root: any): {
    items: Array<{ videoId: string; title: string; duration: string; channelName: string }>;
    continuationToken: string;
  } {
    const items: Array<{ videoId: string; title: string; duration: string; channelName: string }> = [];
    let continuationToken = '';

    function walk(node: any) {
      if (!node || typeof node !== 'object') return;

      // Modern YouTube playlist renderer (2025/2026 lockupViewModel)
      if (node.lockupViewModel && typeof node.lockupViewModel === 'object') {
        const lvm = node.lockupViewModel;
        const vid = String(lvm.contentId || '').trim();
        if (/^[A-Za-z0-9_-]{11}$/.test(vid)) {
          const title = extractTextRuns(lvm?.metadata?.lockupMetadataViewModel?.title);
          const overlays = lvm?.contentImage?.thumbnailViewModel?.overlays;
          let duration = '';
          if (Array.isArray(overlays)) {
            for (const ov of overlays) {
              const badges = ov?.thumbnailBottomOverlayViewModel?.badges;
              if (Array.isArray(badges) && badges[0]?.thumbnailBadgeViewModel?.text) {
                duration = String(badges[0].thumbnailBadgeViewModel.text);
                break;
              }
            }
          }
          const rows = lvm?.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows;
          let channelName = '';
          if (Array.isArray(rows) && rows[0]?.metadataParts?.[0]?.text?.content) {
            channelName = String(rows[0].metadataParts[0].text.content);
          }
          items.push({ videoId: vid, title, duration, channelName });
        }
        return;
      }

      // Classic playlistVideoRenderer fallback
      if (node.playlistVideoRenderer && typeof node.playlistVideoRenderer === 'object') {
        const pvr = node.playlistVideoRenderer;
        const vid = String(pvr.videoId || '').trim();
        if (/^[A-Za-z0-9_-]{11}$/.test(vid)) {
          const title = extractTextRuns(pvr.title);
          const duration = extractTextRuns(pvr.lengthText);
          const channelName = extractTextRuns(pvr.shortBylineText);
          items.push({ videoId: vid, title, duration, channelName });
        }
        return;
      }

      if (!continuationToken && node.continuationItemViewModel) {
        const tok =
          node.continuationItemViewModel?.continuationCommand?.innertubeCommand?.continuationCommand?.token ||
          node.continuationItemViewModel?.continuationEndpoint?.continuationCommand?.token ||
          '';
        if (tok) continuationToken = String(tok);
      }
      if (!continuationToken && node.continuationItemRenderer) {
        const tok = node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token || '';
        if (tok) continuationToken = String(tok);
      }

      if (Array.isArray(node)) {
        for (const el of node) walk(el);
      } else {
        for (const val of Object.values(node)) walk(val);
      }
    }

    walk(root);
    return { items, continuationToken };
  }

  async function fetchYouTubeVideoDetails(videoId: string): Promise<{ title: string; description: string; channelName: string; durationSec: number }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=en`;
      const resp = await fetch(watchUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'ku,ar;q=0.9,en;q=0.8'
        }
      });
      if (!resp.ok) return { title: '', description: '', channelName: '', durationSec: 0 };
      const html = await resp.text();
      const player = extractJsonObjectAfter(html, 'var ytInitialPlayerResponse =');
      const details = player?.videoDetails || {};
      return {
        title: String(details.title || '').trim(),
        description: String(details.shortDescription || '').trim(),
        channelName: String(details.author || '').trim(),
        durationSec: Number(details.lengthSeconds || 0) || 0
      };
    } catch (e) {
      return { title: '', description: '', channelName: '', durationSec: 0 };
    } finally {
      clearTimeout(timer);
    }
  }

  app.post('/api/youtube/playlist', async (req, res) => {
    const rawUrl = String(req.body?.url || req.query?.url || '').trim();
    const playlistId = extractPlaylistIdFromInput(rawUrl);
    if (!playlistId) {
      res.status(400).json({
        success: false,
        error: 'لینکێ پلەیلیستا یوتیوبێ یێ دروست نینە (دڤێت ?list= تێدا بیت).'
      });
      return;
    }

    const ytHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'ku,ar;q=0.9,en;q=0.8'
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    let playlistHtml = '';
    try {
      const playlistUrl = `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}&hl=en`;
      const upstream = await fetch(playlistUrl, { signal: controller.signal, headers: ytHeaders });
      if (!upstream.ok) {
        res.status(upstream.status === 404 ? 404 : 502).json({
          success: false,
          error: `YouTube returned HTTP ${upstream.status}`
        });
        return;
      }
      playlistHtml = await upstream.text();
    } catch (err: any) {
      res.status(502).json({
        success: false,
        error: err?.message || 'Failed to fetch YouTube playlist'
      });
      return;
    } finally {
      clearTimeout(timeoutId);
    }

    const initialData = extractJsonObjectAfter(playlistHtml, 'var ytInitialData =');
    if (!initialData) {
      res.status(502).json({
        success: false,
        error: 'نەهاتە شیکارکرن — پشتڕاست ببە کو پلەیلیست Public یان Unlisted یە.'
      });
      return;
    }

    const playlistTitle =
      String(
        initialData?.metadata?.playlistMetadataRenderer?.title ||
        extractTextRuns(initialData?.header?.playlistHeaderRenderer?.title) ||
        initialData?.microformat?.microformatDataRenderer?.title ||
        ''
      ).trim();

    const apiKeyMatch = playlistHtml.match(/"INNERTUBE_API_KEY":"([A-Za-z0-9_-]+)"/);
    const clientVerMatch = playlistHtml.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
    const innertubeKey = apiKeyMatch ? apiKeyMatch[1] : '';
    const clientVersion = clientVerMatch ? clientVerMatch[1] : '2.20260101.00.00';

    const dedupMap = new Map<string, { videoId: string; title: string; duration: string; channelName: string }>();
    const firstPage = collectPlaylistItemsAndContinuation(initialData.contents || initialData);
    for (const it of firstPage.items) {
      if (!dedupMap.has(it.videoId)) dedupMap.set(it.videoId, it);
    }

    // Fetch continuation pages if playlist has > 100 videos (capped safely at 5 extra pages / 300 items)
    let nextToken = firstPage.continuationToken;
    let pageCount = 0;
    while (nextToken && innertubeKey && pageCount < 5 && dedupMap.size < 300) {
      pageCount++;
      const contCtrl = new AbortController();
      const contTimer = setTimeout(() => contCtrl.abort(), 10000);
      try {
        const contRes = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(innertubeKey)}`, {
          method: 'POST',
          signal: contCtrl.signal,
          headers: {
            ...ytHeaders,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: 'WEB',
                clientVersion
              }
            },
            continuation: nextToken
          })
        });
        if (!contRes.ok) break;
        const contJson = await contRes.json();
        const nextPage = collectPlaylistItemsAndContinuation(contJson);
        let addedAny = false;
        for (const it of nextPage.items) {
          if (!dedupMap.has(it.videoId)) {
            dedupMap.set(it.videoId, it);
            addedAny = true;
          }
        }
        if (!addedAny || !nextPage.continuationToken || nextPage.continuationToken === nextToken) {
          break;
        }
        nextToken = nextPage.continuationToken;
      } catch (e) {
        break;
      } finally {
        clearTimeout(contTimer);
      }
    }

    const baseVideos = Array.from(dedupMap.values()).slice(0, 200);
    if (baseVideos.length === 0) {
      res.status(404).json({
        success: false,
        error: 'چ ڤیدیۆ د ڤێ پلەیلیستێ دا نەهاتنە دیتن (دبیت تایبەت بیت یان ڤاڵا بیت).'
      });
      return;
    }

    // Enrich with full video descriptions concurrently in bounded batches of 8
    const enriched: Array<{
      index: number;
      videoId: string;
      title: string;
      description: string;
      duration: string;
      channelName: string;
      youtubeUrl: string;
      thumbnail: string;
    }> = new Array(baseVideos.length);

    const BATCH_SIZE = 8;
    for (let start = 0; start < baseVideos.length; start += BATCH_SIZE) {
      const slice = baseVideos.slice(start, start + BATCH_SIZE);
      await Promise.all(
        slice.map(async (item, offset) => {
          const idx = start + offset;
          const details = await fetchYouTubeVideoDetails(item.videoId);
          enriched[idx] = {
            index: idx + 1,
            videoId: item.videoId,
            title: details.title || item.title || `Video ${idx + 1}`,
            description: details.description || '',
            duration: item.duration || '',
            channelName: details.channelName || item.channelName || '',
            youtubeUrl: `https://www.youtube.com/watch?v=${item.videoId}`,
            thumbnail: `https://img.youtube.com/vi/${item.videoId}/hqdefault.jpg`
          };
        })
      );
    }

    res.json({
      success: true,
      playlistId,
      playlistTitle,
      totalCount: enriched.length,
      videos: enriched
    });
  });

  // =========================================================================
  // ADMIN TEMPLATE ENDPOINTS
  // =========================================================================
  app.get('/api/admin/template', (req, res) => {
    res.json(getAiTemplateConfig());
  });

  app.post('/api/admin/template', (req, res) => {
    try {
      const newConfig = { ...getAiTemplateConfig(), ...req.body, updatedAt: Date.now() };
      fs.writeFileSync(TEMPLATE_FILE, JSON.stringify(newConfig, null, 2), 'utf-8');
      res.json({ success: true, config: newConfig });
    } catch (e: any) {
      console.error('Error saving template config:', e);
      res.status(500).json({ error: e.message || 'Failed to save template configuration' });
    }
  });

  // =========================================================================
  // SERVER-SIDE GEMINI STATUS CHECK & PROXY ENDPOINTS
  // =========================================================================
  app.get('/api/gemini/status', async (req, res) => {
    const apiKey = resolveRequestGeminiApiKey(req.headers);
    if (!apiKey) {
      return res.json({
        success: false,
        ready: false,
        error: 'GEMINI_API_KEY is not configured on the server.'
      });
    }

    if (req.query.probe === '1') {
      try {
        const client = getServerAiClient(req.headers);
        const testRes = await generateContentWithFallback(
          client,
          'gemini-2.5-flash',
          { contents: 'Reply with OK' },
          true,
          apiKey
        );
        return res.json({
          success: Boolean(testRes?.text),
          ready: Boolean(testRes?.text),
          model: 'gemini-2.5-flash'
        });
      } catch (err: any) {
        console.error('Server Gemini status check failed:', err);
        return res.status(500).json({
          success: false,
          ready: false,
          error: err.message || 'Gemini service is unavailable on the server.'
        });
      }
    }

    return res.json({
      success: true,
      ready: true,
      serverProxy: true,
      model: 'gemini-2.5-flash'
    });
  });

  const SERVER_DEFAULT_MODEL = 'gemini-2.5-flash';
  const serverUnavailableModelsByKey = new Map<string, Set<string>>();
  const serverOverloadedModels = new Map<string, number>();

  function getKeyBucket(apiKey?: string): string {
    const k = String(apiKey || process.env.GEMINI_API_KEY || '').trim();
    return k ? k.slice(-10) : 'default';
  }

  function resolveServerModel(requestedModel: string): string {
    const clean = String(requestedModel || '').replace(/^models\//, '').trim();
    const legacyMap: Record<string, string> = {
      'gemini-2.0-flash': SERVER_DEFAULT_MODEL,
      'gemini-2.0-flash-lite': 'gemini-3.1-flash-lite',
      'gemini-1.5-flash': SERVER_DEFAULT_MODEL,
      'gemini-1.5-pro': 'gemini-2.5-pro',
      'gemini-2.0-pro': 'gemini-2.5-pro',
      'gemini-pro': 'gemini-2.5-pro'
    };
    const normalized = legacyMap[clean] || clean;
    const supported = new Set([
      'gemini-2.5-flash',
      'gemini-3.8-flash',
      'gemini-3-flash-preview',
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
      'gemini-4-argon',
      'gemini-4-carbon',
      'gemini-2.5-pro'
    ]);
    if (supported.has(normalized)) return normalized;
    return SERVER_DEFAULT_MODEL;
  }

  function buildServerModelCandidates(requestedModel: string, allowFallback: boolean, apiKey?: string): string[] {
    const primary = resolveServerModel(requestedModel);
    if (!allowFallback) return [primary];
    const bucket = getKeyBucket(apiKey);
    const unavailable = serverUnavailableModelsByKey.get(bucket);
    const now = Date.now();
    const ordered = Array.from(
      new Set([
        primary,
        'gemini-3.8-flash',
        'gemini-3-flash-preview',
        'gemini-4-hydrogen',
        'gemini-3.1-flash-lite',
        'gemini-2.5-flash',
        'gemini-2.5-pro'
      ])
    );
    const available = ordered.filter((m) => {
      if (unavailable && unavailable.has(m)) return false;
      const overloadUntil = serverOverloadedModels.get(`${bucket}:${m}`) || 0;
      return overloadUntil <= now;
    });
    return available.length > 0 ? available : ordered;
  }

  function isRetriableModelFailure(err: any): { retriable: boolean; permanentForKey: boolean; overloaded: boolean } {
    const msg = String(err?.message || '');
    const status = Number(err?.status || err?.code || 0);
    const permanentForKey =
      status === 404 ||
      /no longer available|unavailable for new users|not found|not supported|deprecated/i.test(msg);
    const overloaded =
      status === 429 ||
      status === 503 ||
      /high demand|spikes in demand|overload|temporarily unavailable|try again later|resource_exhausted|quota|rate limit/i.test(msg);
    const retriable = permanentForKey || overloaded || status === 500;
    return { retriable, permanentForKey, overloaded };
  }

  function recordModelFailure(model: string, info: { permanentForKey: boolean; overloaded: boolean }, apiKey?: string) {
    const bucket = getKeyBucket(apiKey);
    if (info.permanentForKey) {
      let set = serverUnavailableModelsByKey.get(bucket);
      if (!set) {
        set = new Set<string>();
        serverUnavailableModelsByKey.set(bucket, set);
      }
      set.add(model);
    } else if (info.overloaded) {
      serverOverloadedModels.set(`${bucket}:${model}`, Date.now() + 45000);
    }
  }

  async function generateContentWithFallback(
    ai: GoogleGenAI,
    requestedModel: string,
    params: { contents: any; config?: any },
    allowFallback = true,
    apiKey?: string
  ) {
    const candidates = buildServerModelCandidates(requestedModel, allowFallback, apiKey);
    let lastErr: any = null;
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      let curConfig = params.config;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return await ai.models.generateContent({
            model: candidate,
            contents: params.contents,
            config: curConfig
          });
        } catch (err: any) {
          lastErr = err;
          const msg = String(err?.message || '');
          const status = Number(err?.status || err?.code || 0);
          if (attempt === 0 && curConfig && curConfig.thinkingConfig && (status === 400 || /thinking/i.test(msg))) {
            const stripped = { ...curConfig };
            delete stripped.thinkingConfig;
            curConfig = stripped;
            continue;
          }
          const info = isRetriableModelFailure(err);
          recordModelFailure(candidate, info, apiKey);
          if (!info.retriable || i === candidates.length - 1) {
            throw err;
          }
          break;
        }
      }
    }
    throw lastErr;
  }

  async function generateContentStreamWithFallback(
    ai: GoogleGenAI,
    requestedModel: string,
    params: { contents: any; config?: any },
    allowFallback = true,
    apiKey?: string
  ) {
    const candidates = buildServerModelCandidates(requestedModel, allowFallback, apiKey);
    let lastErr: any = null;
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      let curConfig = params.config;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return await ai.models.generateContentStream({
            model: candidate,
            contents: params.contents,
            config: curConfig
          });
        } catch (err: any) {
          lastErr = err;
          const msg = String(err?.message || '');
          const status = Number(err?.status || err?.code || 0);
          if (attempt === 0 && curConfig && curConfig.thinkingConfig && (status === 400 || /thinking/i.test(msg))) {
            const stripped = { ...curConfig };
            delete stripped.thinkingConfig;
            curConfig = stripped;
            continue;
          }
          const info = isRetriableModelFailure(err);
          recordModelFailure(candidate, info, apiKey);
          if (!info.retriable || i === candidates.length - 1) {
            throw err;
          }
          break;
        }
      }
    }
    throw lastErr;
  }

  function parseGeminiJson(rawText: string): any {
    const cleaned = String(rawText || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/, '')
      .trim();
    try {
      return JSON.parse(cleaned || '{}');
    } catch (e) {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start !== -1 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1));
      }
      throw e;
    }
  }

  app.post('/api/gemini/v1beta/models/:modelAction', async (req, res) => {
    try {
      const activeApiKey = resolveRequestGeminiApiKey(req.headers);
      const ai = getServerAiClient(req.headers);
      const rawParam = String(req.params.modelAction || '');
      const colonIdx = rawParam.indexOf(':');
      const requestedModel = colonIdx >= 0 ? rawParam.slice(0, colonIdx) : rawParam;
      const action = colonIdx >= 0 ? rawParam.slice(colonIdx + 1) : 'generateContent';
      const resolvedModel = resolveServerModel(requestedModel);

      const body = req.body || {};
      const contents = body.contents || [{ role: 'user', parts: [{ text: '' }] }];
      const config: Record<string, any> = {};

      if (body.systemInstruction) {
        if (typeof body.systemInstruction === 'string') {
          config.systemInstruction = body.systemInstruction;
        } else if (Array.isArray(body.systemInstruction.parts)) {
          const sysText = body.systemInstruction.parts
            .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
            .filter(Boolean)
            .join('\n');
          if (sysText) config.systemInstruction = sysText;
        }
      }

      if (body.generationConfig && typeof body.generationConfig === 'object') {
        const gc = body.generationConfig;
        if (gc.responseMimeType) config.responseMimeType = gc.responseMimeType;
        if (gc.responseSchema) config.responseSchema = gc.responseSchema;
        if (typeof gc.maxOutputTokens === 'number') config.maxOutputTokens = gc.maxOutputTokens;
        if (gc.thinkingConfig && typeof gc.thinkingConfig === 'object') config.thinkingConfig = gc.thinkingConfig;
      }

      const isStream = action === 'streamGenerateContent' || req.query.alt === 'sse';

      if (isStream) {
        const stream = await generateContentStreamWithFallback(
          ai,
          resolvedModel,
          { contents, config },
          true,
          activeApiKey
        );

        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        for await (const chunk of stream) {
          const chunkText = chunk.text || '';
          const payload = {
            candidates: [
              {
                content: {
                  parts: chunkText ? [{ text: chunkText }] : []
                }
              }
            ]
          };
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
        res.end();
        return;
      }

      const response = await generateContentWithFallback(
        ai,
        resolvedModel,
        { contents, config },
        true,
        activeApiKey
      );

      res.json({
        candidates: [
          {
            content: {
              parts: [{ text: response.text || '' }]
            }
          }
        ]
      });
    } catch (err: any) {
      console.error('Server Gemini proxy error:', err);
      const status = typeof err?.status === 'number' ? err.status : 500;
      if (!res.headersSent) {
        res.status(status >= 400 && status < 600 ? status : 500).json({
          error: {
            message: err?.message || 'Error occurred while contacting Gemini API'
          }
        });
      } else {
        res.write(`data: ${JSON.stringify({ error: { message: err?.message || 'Stream error' } })}\n\n`);
        res.end();
      }
    }
  });

  // =========================================================================
  // GEMINI TEACHER CONTENT GENERATION ENDPOINT (Server-Side Only)
  // =========================================================================
  app.post('/api/gemini/generate-teacher-content', async (req, res) => {
    try {
      const ai = getServerAiClient(req.headers);
      const {
        subject = 'کیمیا',
        grade = '12',
        chapter = 'بەشی ١',
        title = '',
        lang = 'ku_ba', // ku_ba, ku_so, ar, en
        questionsCount = 5,
        teacherIdeas = '',
        sourceText = '',
        fileData = '',
        fileType = '',
        teacherName = 'م. حسێن ئەکرەم زێباری'
      } = req.body;

      const templateConfig = getAiTemplateConfig();
      const numQuestions = Math.min(Math.max(Number(questionsCount) || 5, 1), 1000);
      const normalizedLang = normalizeServerLang(lang, 'ku_ba');

      const dialectName =
        normalizedLang === 'ku_so'
          ? 'Kurdish Sorani (کوردی سۆرانی)'
          : normalizedLang === 'ar'
          ? 'Arabic (العربية)'
          : normalizedLang === 'en'
          ? 'English'
          : normalizedLang === 'syr'
          ? 'Syriac (ܣܘܪܝܝܐ / السريانية / سریانی)'
          : 'Kurdish Badini (کوردی بادینی / بهديني)';

      const promptParts: any[] = [];

      // Attach uploaded image or PDF as inlineData when provided
      if (fileData && typeof fileData === 'string') {
        const detectedMime = fileType || (fileData.match(/^data:([^;]+);base64,/)?.[1] || '');
        if (detectedMime && (detectedMime.startsWith('image/') || detectedMime === 'application/pdf')) {
          const cleanBase64 = fileData.replace(/^data:[^;]+;base64,/, '');
          if (cleanBase64) {
            promptParts.push({
              inlineData: {
                mimeType: detectedMime,
                data: cleanBase64
              }
            });
          }
        }
      }

      // Build comprehensive prompt
      const promptText = `
You are an expert curriculum educator and master presentation designer for Kurdistan schools (KRG Ministry of Education).
Generate educational content for the following context:

- Subject: ${subject}
- Grade: Grade ${grade} (پۆلی ${grade})
- Chapter / Topic: ${chapter || 'بابەتی سەرەکی'}
- Title: ${title || `${subject} - وانە و پوختە`}
- Teacher Name: ${teacherName}
- Target Language: ${dialectName} (Please use authentic educational terminology in ${dialectName})
- Number of Multiple-Choice Questions: ${numQuestions}

${teacherIdeas ? `Teacher's specific ideas & directions: "${teacherIdeas}"` : 'Teacher requests automatic curriculum-aligned presentation and high-yield questions.'}
${sourceText ? `Provided study text / notes / document content:\n"""\n${sourceText}\n"""` : ''}

Admin System Guidelines:
${templateConfig.systemPromptInstructions}

Requirements:
1. Create a 5 to 7 slide PowerPoint-style presentation structure.
   - Slide 1 must be the Title/Intro slide with layout "intro".
   - Following slides must cover: Core definitions, Key laws or scientific principles, Practical examples or formulas, and Key Summary & Review.
   - Each slide must have a clear title, a badge tag (e.g., پێناسە, یاسا, نموونە, گرنگ), a short summary banner, and 3-4 bullet points.
   - If applicable to the subject, include "formulaBox" with mathematical/chemical equation (e.g. C = n/V, F = m*a, etc.).
   - Include a golden tip / key takeaway in "keyTakeaway".
   - Suggest a FontAwesome icon name (e.g. "fa-flask", "fa-atom", "fa-calculator", "fa-dna", "fa-lightbulb", "fa-graduation-cap").

2. Create exactly ${numQuestions} modern interactive multiple-choice questions (پرسیارێن هەڵبژارتن) in ${dialectName}:
   - 4 choices per question (A, B, C, D).
   - "correctIndex" (0, 1, 2, or 3).
   - Detailed "explanation" clarifying why that answer is correct and reinforcing the learning point.
   - "difficulty" level: "ئاسان" | "ناوەند" | "پێشکەوتوو".

Return STRICT JSON complying with the requested schema. No markdown formatting outside of JSON.
`;

      const requestedModel = req.headers['x-gemini-model'] || req.body?.model || SERVER_DEFAULT_MODEL;
      const resolvedModel = resolveServerModel(String(requestedModel));
      const activeApiKey = resolveRequestGeminiApiKey(req.headers);

      promptParts.push({ text: promptText });

      // Call selected Gemini model on the server
      const response = await generateContentWithFallback(
        ai,
        resolvedModel,
        {
          contents: { parts: promptParts },
          config: {
            systemInstruction: 'You are an educational AI assistant generating structured Kurdish curriculum PowerPoint slides and multiple choice questions.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                presentationTitle: { type: Type.STRING },
                presentationSubtitle: { type: Type.STRING },
                chapter: { type: Type.STRING },
                slides: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      badge: { type: Type.STRING },
                      layout: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      bullets: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                      },
                      formulaBox: { type: Type.STRING },
                      keyTakeaway: { type: Type.STRING },
                      icon: { type: Type.STRING }
                    },
                    required: ['id', 'title', 'bullets']
                  }
                },
                quizzes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                      },
                      correctIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                      chapter: { type: Type.STRING },
                      difficulty: { type: Type.STRING }
                    },
                    required: ['question', 'options', 'correctIndex', 'explanation']
                  }
                }
              },
              required: ['presentationTitle', 'slides', 'quizzes']
            }
          }
        },
        true,
        activeApiKey
      );

      let parsedData: any = {};
      try {
        parsedData = parseGeminiJson(response.text || '{}');
      } catch (parseErr) {
        console.error('Failed to parse Gemini JSON output:', parseErr, response.text);
        throw new Error('Gemini output could not be parsed as JSON');
      }

      // Compile the PowerPoint-style HTML presentation using Admin template config
      const presentationPayload: PresentationData = {
        presentationTitle: parsedData.presentationTitle || title || `${subject} - وانە و پوختە`,
        presentationSubtitle: parsedData.presentationSubtitle || chapter,
        grade: String(grade),
        subject,
        teacherName,
        chapter: parsedData.chapter || chapter,
        lang: normalizedLang,
        themeConfig: templateConfig,
        slides: parsedData.slides || []
      };

      const fullHtmlPresentation = generatePowerPointHtml(presentationPayload);

      res.json({
        success: true,
        presentationTitle: presentationPayload.presentationTitle,
        presentationSubtitle: presentationPayload.presentationSubtitle,
        chapter: presentationPayload.chapter,
        slides: presentationPayload.slides,
        quizzes: parsedData.quizzes || [],
        htmlContent: fullHtmlPresentation,
        templateConfig
      });
    } catch (err: any) {
      console.error('Error generating teacher content with Gemini:', err);
      const status = typeof err?.status === 'number' ? err.status : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        success: false,
        error: err.message || 'Error occurred while contacting Gemini API'
      });
    }
  });

  // =========================================================================
  // GEMINI STUDY STUDIO (FLASHCARDS & MCQS - AI GENERATE OR CODE CONVERSION)
  // =========================================================================
  app.post('/api/gemini/generate-study-items', async (req, res) => {
    try {
      const ai = getServerAiClient(req.headers);
      const {
        mode = 'flashcards', // 'flashcards' | 'quizzes'
        action = 'generate', // 'generate' | 'convert_code'
        subject = 'کیمیا',
        grade = '12',
        chapter = 'بەشی ١',
        lang = 'ku_ba',
        count = 10,
        topicNotes = '',
        sourceCode = '',
        fileData = '',
        fileType = '',
        fileName = '',
        attachments = []
      } = req.body || {};

      const targetMode = mode === 'quizzes' ? 'quizzes' : 'flashcards';
      const targetAction = action === 'convert_code' ? 'convert_code' : 'generate';
      const numItems = Math.min(Math.max(Number(count) || 10, 1), 60);
      const normalizedLang = normalizeServerLang(lang, 'ku_ba');
      const dialectName =
        normalizedLang === 'ku_so'
          ? 'Kurdish Sorani (کوردی سۆرانی)'
          : normalizedLang === 'ar'
          ? 'Arabic (العربية)'
          : normalizedLang === 'en'
          ? 'English'
          : normalizedLang === 'syr'
          ? 'Syriac (ܣܘܪܝܝܐ / السريانية / سریانی)'
          : 'Kurdish Badini (کوردی بادینی / بهديني)';

      const promptParts: any[] = [];
      const extractedTextBlocks: string[] = [];

      if (Array.isArray(attachments) && attachments.length > 0) {
        attachments.slice(0, 12).forEach((att: any, idx: number) => {
          if (!att || typeof att !== 'object') return;
          const attName = String(att.name || `file-${idx + 1}`).slice(0, 180);
          const rawMime = String(att.inlineMime || att.mimeType || '').toLowerCase();
          const rawB64 = typeof att.base64Data === 'string' ? att.base64Data : '';
          const cleanB64 = rawB64.replace(/^data:[^;]+;base64,/, '');
          const isInlineAllowed =
            rawMime &&
            (rawMime.startsWith('image/') ||
              rawMime === 'application/pdf' ||
              rawMime.startsWith('audio/') ||
              rawMime.startsWith('video/'));

          if (cleanB64 && isInlineAllowed) {
            promptParts.push({
              inlineData: {
                mimeType: rawMime,
                data: cleanB64
              }
            });
            extractedTextBlocks.push(`[Attached Media #${idx + 1}: "${attName}" (${rawMime})]`);
          }
          if (typeof att.extractedText === 'string' && att.extractedText.trim()) {
            extractedTextBlocks.push(
              `[Attached File #${idx + 1}: "${attName}" (${rawMime || 'text'})]\n${att.extractedText.slice(0, 45000)}`
            );
          }
        });
      }

      if (fileData && typeof fileData === 'string' && promptParts.length === 0) {
        const detectedMime = fileType || (fileData.match(/^data:([^;]+);base64,/)?.[1] || '');
        if (detectedMime && (detectedMime.startsWith('image/') || detectedMime === 'application/pdf')) {
          const cleanBase64 = fileData.replace(/^data:[^;]+;base64,/, '');
          if (cleanBase64) {
            promptParts.push({
              inlineData: {
                mimeType: detectedMime,
                data: cleanBase64
              }
            });
          }
        }
      }

      const trimmedCode = String(sourceCode || '').slice(0, 120000);
      if (targetAction === 'convert_code' && !trimmedCode && promptParts.length === 0 && extractedTextBlocks.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'تکایە کۆد یان فایلێ بنڤیسە بۆ گۆڕینێ'
        });
      }

      const taskInstruction =
        targetAction === 'convert_code'
          ? `Analyze and extract/convert ALL educational items found inside the provided code/file (${fileName || 'uploaded code'}) into clean ${
              targetMode === 'flashcards' ? 'flashcards (front, back, hint, chapter)' : 'multiple-choice questions (4 options, correctIndex, explanation, chapter, difficulty)'
            }. Preserve the exact scientific/educational accuracy and convert into ${dialectName} if text is mixed or preserve the original ${dialectName} terms cleanly. If the code contains an interactive quiz/flashcard script, HTML DOM cards, JS arrays, JSON objects, or notes, extract every item (up to ${Math.max(numItems, 50)} items).`
          : `Create ${numItems} high-yield, exam-focused ${
              targetMode === 'flashcards'
                ? 'study flashcards (front question/term/concept, back concise accurate answer/formula/definition, optional short memory hint, chapter)'
                : 'multiple-choice questions with 4 distinct choices, 0-based correctIndex (0..3), and a clear explanation'
            } for Kurdistan KRG curriculum in ${dialectName}. Examine ALL attached images, photos, PDFs, documents, and notes carefully.`;

      const combinedAttachmentsText = extractedTextBlocks.join('\n\n').slice(0, 90000);

      const promptText = `
You are an expert curriculum designer for Kurdistan schools.
Context:
- Grade: ${grade}
- Subject: ${subject}
- Chapter: ${chapter || 'وانەیا سەرەکی'}
- Target Language: ${dialectName}
- Requested Output Mode: ${targetMode}

${topicNotes ? `Teacher/Admin Notes or Study Content:\n"""\n${String(topicNotes).slice(0, 30000)}\n"""\n` : ''}
${combinedAttachmentsText ? `Uploaded Documents & Photos Context:\n"""\n${combinedAttachmentsText}\n"""\n` : ''}
${trimmedCode ? `Source Code / File Content to Convert (${fileName || 'code'}):\n\`\`\`\n${trimmedCode}\n\`\`\`\n` : ''}

Task:
${taskInstruction}

Return STRICT JSON matching the schema. Do not include markdown fences.
`;

      promptParts.push({ text: promptText });

      const responseSchema =
        targetMode === 'flashcards'
          ? {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      front: { type: Type.STRING },
                      back: { type: Type.STRING },
                      hint: { type: Type.STRING },
                      chapter: { type: Type.STRING }
                    },
                    required: ['front', 'back']
                  }
                }
              },
              required: ['items']
            }
          : {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                      },
                      correctIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                      chapter: { type: Type.STRING },
                      difficulty: { type: Type.STRING }
                    },
                    required: ['question', 'options', 'correctIndex', 'explanation']
                  }
                }
              },
              required: ['items']
            };

      const studyModel = req.headers['x-gemini-model'] || req.body?.model || SERVER_DEFAULT_MODEL;
      const resolvedStudyModel = resolveServerModel(String(studyModel));
      const activeApiKey = resolveRequestGeminiApiKey(req.headers);

      const response = await generateContentWithFallback(
        ai,
        resolvedStudyModel,
        {
          contents: { parts: promptParts },
          config: {
            systemInstruction:
              targetMode === 'flashcards'
                ? 'You extract and create accurate, concise study flashcards as strict JSON.'
                : 'You extract and create accurate 4-option multiple-choice questions as strict JSON.',
            responseMimeType: 'application/json',
            responseSchema
          }
        },
        true,
        activeApiKey
      );

      let parsed: any = {};
      try {
        parsed = parseGeminiJson(response.text || '{}');
      } catch (e) {
        console.error('Failed to parse study-items JSON:', e, response.text);
        throw new Error('Gemini output could not be parsed as JSON');
      }

      const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
      const items =
        targetMode === 'flashcards'
          ? rawItems
              .map((it: any) => ({
                front: String(it?.front || '').trim(),
                back: String(it?.back || '').trim(),
                hint: String(it?.hint || '').trim(),
                chapter: String(it?.chapter || chapter || '').trim()
              }))
              .filter((it: any) => it.front && it.back)
          : rawItems
              .map((it: any) => {
                const opts = Array.isArray(it?.options)
                  ? it.options.map((o: any) => String(o ?? '').trim()).filter(Boolean).slice(0, 4)
                  : [];
                while (opts.length < 4) opts.push(`بژاردە ${opts.length + 1}`);
                const idxRaw = Number(it?.correctIndex);
                const correctIndex = Number.isInteger(idxRaw) && idxRaw >= 0 && idxRaw < 4 ? idxRaw : 0;
                return {
                  question: String(it?.question || '').trim(),
                  options: opts,
                  correctIndex,
                  explanation: String(it?.explanation || '').trim(),
                  chapter: String(it?.chapter || chapter || '').trim(),
                  difficulty: String(it?.difficulty || 'ناوەند').trim()
                };
              })
              .filter((it: any) => it.question && it.options.length >= 2);

      res.json({
        success: true,
        mode: targetMode,
        action: targetAction,
        items
      });
    } catch (err: any) {
      console.error('Error in /api/gemini/generate-study-items:', err);
      const status = typeof err?.status === 'number' ? err.status : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        success: false,
        error: err?.message || 'Error occurred while contacting Gemini API'
      });
    }
  });

  // =========================================================================
  // GEMINI MULTI-LANGUAGE TRANSLATION FOR FLASHCARDS & QUIZZES (1-CLICK)
  // =========================================================================
  app.post('/api/gemini/translate-study-items', async (req, res) => {
    try {
      const ai = getServerAiClient(req.headers);
      const {
        mode = 'flashcards',
        sourceLang = 'auto',
        targetLangs = VALID_SERVER_LANGS,
        items = [],
        subject = '',
        grade = '',
        chapter = ''
      } = req.body || {};

      const targetMode = mode === 'quizzes' ? 'quizzes' : 'flashcards';
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No items provided to translate.'
        });
      }

      const cleanItems = items.slice(0, 60);
      const normalizedSource =
        sourceLang && sourceLang !== 'auto' && sourceLang !== 'all'
          ? normalizeServerLang(sourceLang, '')
          : '';

      const requestedTargets = (Array.isArray(targetLangs) && targetLangs.length > 0
        ? targetLangs
        : Array.from(VALID_SERVER_LANGS)
      )
        .map((l: any) => normalizeServerLang(l, ''))
        .filter((l: string) => Boolean(l));

      const uniqueTargets = Array.from(new Set(requestedTargets));
      if (uniqueTargets.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No valid target languages provided.'
        });
      }

      const langDescriptions: Record<string, string> = {
        ku_ba: 'Kurdish Badini (کوردی بادینی / بەهدینی in Arabic script — use natural Badini grammar like دێ، ڤی، بەرسڤ، هەلبژێرە، چێدکەتن, NOT Sorani)',
        ku_so: 'Kurdish Sorani (کوردی سۆرانی in Arabic script — use natural Sorani grammar like دەبێت، وەڵام، هەڵبژێرە، دەکات, NOT Badini)',
        ar: 'Modern Standard Arabic (العربية الفصحى التعليمية)',
        en: 'Clear Academic English',
        syr: 'Syriac / Sureth (ܣܘܪܝܝܐ in Syriac script, clear educational terminology)'
      };

      const translateModel = req.headers['x-gemini-model'] || req.body?.model || SERVER_DEFAULT_MODEL;
      const resolvedModel = resolveServerModel(String(translateModel));
      const activeApiKey = resolveRequestGeminiApiKey(req.headers);

      const responseSchema =
        targetMode === 'flashcards'
          ? {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      front: { type: Type.STRING },
                      back: { type: Type.STRING },
                      hint: { type: Type.STRING },
                      chapter: { type: Type.STRING }
                    },
                    required: ['front', 'back']
                  }
                }
              },
              required: ['items']
            }
          : {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                      },
                      correctIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                      chapter: { type: Type.STRING },
                      difficulty: { type: Type.STRING }
                    },
                    required: ['question', 'options', 'correctIndex', 'explanation']
                  }
                }
              },
              required: ['items']
            };

      const translations: Record<string, any[]> = {};
      const failedLangs: Record<string, string> = {};

      await Promise.all(
        uniqueTargets.map(async (targetLang) => {
          if (normalizedSource && targetLang === normalizedSource) {
            translations[targetLang] = cleanItems.map((it: any) =>
              targetMode === 'flashcards'
                ? {
                    front: String(it?.front || '').trim(),
                    back: String(it?.back || '').trim(),
                    hint: String(it?.hint || '').trim(),
                    chapter: String(it?.chapter || chapter || '').trim()
                  }
                : {
                    question: String(it?.question || '').trim(),
                    options: Array.isArray(it?.options) ? it.options.map((o: any) => String(o ?? '').trim()).slice(0, 4) : ['', '', '', ''],
                    correctIndex: Number(it?.correctIndex) || 0,
                    explanation: String(it?.explanation || '').trim(),
                    chapter: String(it?.chapter || chapter || '').trim(),
                    difficulty: String(it?.difficulty || '').trim()
                  }
            );
            return;
          }

          const langDesc = langDescriptions[targetLang] || targetLang;
          const promptText = `
You are an expert educational translator for Kurdistan KRG curriculum.
Context: Subject="${subject || 'General'}", Grade="${grade || ''}", Chapter="${chapter || ''}".
Task: Translate EVERY item in the input JSON array below from ${normalizedSource || 'the source language'} into ${langDesc}.

Strict Rules:
1. Keep the EXACT SAME number of items (${cleanItems.length}) in the EXACT SAME order.
2. Preserve all mathematical formulas, equations, chemical symbols (e.g., H2O, CO2, x^2, \\frac{a}{b}), numbers, and units accurately.
3. ${
            targetMode === 'flashcards'
              ? 'Translate "front", "back", "hint" (leave empty if empty), and "chapter".'
              : 'Translate "question", all 4 strings in "options", "explanation", "chapter", and "difficulty". Keep "correctIndex" pointing to the EXACT SAME correct choice (0..3).'
          }
4. Do NOT mix dialects (e.g. if translating to Badini ku_ba, use authentic Badini; if Sorani ku_so, use authentic Sorani; if Syriac syr, use Syriac script ܣܘܪܝܝܐ).

Input Items JSON:
${JSON.stringify(cleanItems)}

Return STRICT JSON matching the schema.
`;

          try {
            const response = await generateContentWithFallback(
              ai,
              resolvedModel,
              {
                contents: [{ role: 'user', parts: [{ text: promptText }] }],
                config: {
                  systemInstruction:
                    'You are a precise educational translator. Output strict JSON matching the schema while keeping exact item count, formula accuracy, and correctIndex.',
                  responseMimeType: 'application/json',
                  responseSchema
                }
              },
              true,
              activeApiKey
            );

            const parsed = parseGeminiJson(response.text || '{}');
            const outRaw = Array.isArray(parsed.items) ? parsed.items : [];
            if (targetMode === 'flashcards') {
              translations[targetLang] = cleanItems.map((orig: any, idx: number) => {
                const tr = outRaw[idx] || {};
                return {
                  front: String(tr.front || orig.front || '').trim(),
                  back: String(tr.back || orig.back || '').trim(),
                  hint: String(tr.hint ?? orig.hint ?? '').trim(),
                  chapter: String(tr.chapter || orig.chapter || chapter || '').trim()
                };
              });
            } else {
              translations[targetLang] = cleanItems.map((orig: any, idx: number) => {
                const tr = outRaw[idx] || {};
                const origOpts = Array.isArray(orig.options) ? orig.options : [];
                const trOpts = Array.isArray(tr.options)
                  ? tr.options.map((o: any) => String(o ?? '').trim()).filter(Boolean).slice(0, 4)
                  : [];
                while (trOpts.length < 4) {
                  trOpts.push(String(origOpts[trOpts.length] || `Option ${trOpts.length + 1}`));
                }
                const origIdx = Number(orig.correctIndex);
                const trIdx = Number(tr.correctIndex);
                const safeIdx =
                  Number.isInteger(origIdx) && origIdx >= 0 && origIdx < 4
                    ? origIdx
                    : Number.isInteger(trIdx) && trIdx >= 0 && trIdx < 4
                    ? trIdx
                    : 0;
                return {
                  question: String(tr.question || orig.question || '').trim(),
                  options: trOpts,
                  correctIndex: safeIdx,
                  explanation: String(tr.explanation ?? orig.explanation ?? '').trim(),
                  chapter: String(tr.chapter || orig.chapter || chapter || '').trim(),
                  difficulty: String(tr.difficulty || orig.difficulty || 'ناوەند').trim()
                };
              });
            }
          } catch (langErr: any) {
            console.error(`Translation failed for ${targetLang}:`, langErr);
            failedLangs[targetLang] = langErr?.message || 'Translation failed';
          }
        })
      );

      if (Object.keys(translations).length === 0) {
        return res.status(500).json({
          success: false,
          error: Object.values(failedLangs)[0] || 'Translation failed for all languages.'
        });
      }

      res.json({
        success: true,
        mode: targetMode,
        translations,
        failedLangs
      });
    } catch (err: any) {
      console.error('Error in /api/gemini/translate-study-items:', err);
      const status = typeof err?.status === 'number' ? err.status : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        success: false,
        error: err?.message || 'Error occurred while translating study items'
      });
    }
  });

  // =========================================================================
  // AI CONTENT MODERATION ROBOT FOR ADMIN APPROVALS & COMMUNITY POSTS
  // =========================================================================
  app.post('/api/ai/moderate-submission', async (req, res) => {
    try {
      const item = req.body?.item && typeof req.body.item === 'object' ? req.body.item : req.body || {};
      const itemType = String(item.type || item.cat || 'content').trim().toLowerCase();
      const title = String(item.title || '').trim();
      const question = String(item.question || '').trim();
      const options = Array.isArray(item.options) ? item.options.map((o: any) => String(o ?? '').trim()) : [];
      const correctIndex = item.correctIndex !== undefined ? Number(item.correctIndex) : -1;
      const explanation = String(item.explanation || '').trim();
      const front = String(item.front || '').trim();
      const back = String(item.back || '').trim();
      const hint = String(item.hint || '').trim();
      const description = String(item.description || '').trim();
      const content = String(item.content || item.summary || '').trim();
      const subject = String(item.subject || '').trim();
      const grade = String(item.grade || '').trim();
      const chapter = String(item.chapter || '').trim();
      const fileType = String(item.fileType || '').trim();
      const urlVal = String(item.youtubeUrl || item.fileUrl || item.url || item.link || '').trim();
      const lang = String(item.lang || item.dialect || 'ku_ba').trim();
      const htmlSnippet = String(item.htmlContent || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1200);

      const meaningfulText = [title, question, ...options, explanation, front, back, hint, description, content, htmlSnippet]
        .filter((s) => s && s !== '#')
        .join(' ')
        .trim();

      if (!meaningfulText && (!urlVal || urlVal === '#')) {
        return res.json({
          success: true,
          approved: false,
          category: 'incomplete',
          reasonKu: 'بابەت بەتاڵە یان چ ناڤەڕۆک و لینکێ دروست تێدا نینە، پێدڤییە ئەدمین پشکنینێ بۆ بکەتن.'
        });
      }

      if (itemType === 'quiz' && (!question || options.filter(Boolean).length < 2)) {
        return res.json({
          success: true,
          approved: false,
          category: 'incomplete',
          reasonKu: 'پرسیارا هەلبژارتنێ یان هەلبژاردنێن وێ ناتەمامن (کێمتر ژ ٢ هەلبژاردنان).'
        });
      }

      if (itemType === 'flashcard' && (!front || !back)) {
        return res.json({
          success: true,
          approved: false,
          category: 'incomplete',
          reasonKu: 'ڕووێ پێشێ یان ڕووێ پشتێ یێ فلاش کارتی بەتاڵە.'
        });
      }

      const ai = getServerAiClient(req.headers);
      const activeApiKey = resolveRequestGeminiApiKey(req.headers);
      const requestedModel = String(req.headers['x-gemini-model'] || req.body?.model || 'gemini-4-hydrogen');
      const resolvedModel = resolveServerModel(requestedModel);

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          approved: { type: Type.BOOLEAN },
          category: { type: Type.STRING },
          reasonKu: { type: Type.STRING }
        },
        required: ['approved', 'category', 'reasonKu']
      };

      const inspectionPayload = {
        type: itemType,
        lang,
        subject,
        grade,
        chapter,
        fileType,
        title: title.slice(0, 300),
        question: question.slice(0, 600),
        options: options.slice(0, 6),
        correctIndex,
        explanation: explanation.slice(0, 600),
        front: front.slice(0, 400),
        back: back.slice(0, 600),
        hint: hint.slice(0, 300),
        description: description.slice(0, 800),
        content: content.slice(0, 2000),
        htmlPreviewText: htmlSnippet,
        url: urlVal === '#' ? '' : urlVal.slice(0, 400)
      };

      const promptText = `Review this educational platform submission carefully as an automated Kurdish Badini educational moderator robot.

Submission data (JSON):
${JSON.stringify(inspectionPayload, null, 2)}

Moderation Criteria:
1. Approve (approved: true, category: "clean") ONLY when the item is genuinely educational, appropriate for school/university students, coherent (not random keyboard gibberish like "asdfgh" or "test123"), free of profanity/hate/harassment/explicit/spam/scam links, and structurally valid for its type:
   - For "quiz": question is clear, options are meaningful, and if correctIndex >= 0 the marked answer is scientifically/academically plausible (flag if blatantly wrong answer key or nonsensical question).
   - For "flashcard": both front and back have clear, accurate educational content.
   - For "video": title is meaningful and if a URL is present it looks like a valid YouTube/video URL.
   - For "malzama" / "summary" / "custom_item" / "post": clear educational or helpful student announcement/material, safe links, no toxic or spam text. Note: if a PDF/image/PPTX file has a meaningful title & description and a valid fileType/url/upload reference, allow it unless the text itself has an issue.
2. Reject/Hold for admin (approved: false) whenever ANY issue exists:
   - category values: "incomplete", "inaccurate", "inappropriate", "spam", "broken_link"
   - Always write reasonKu in clear Kurdish Badini (کوردی بادینی) explaining in 1 concise sentence why it was approved or why it needs manual admin review.`;

      const response = await generateContentWithFallback(
        ai,
        resolvedModel,
        {
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          config: {
            systemInstruction:
              'You are a strict yet fair automated educational content moderation robot for a Kurdistan e-learning platform. Respond strictly in JSON matching the schema. Write reasonKu in natural Kurdish Badini (Arabic script).',
            responseMimeType: 'application/json',
            responseSchema
          }
        },
        true,
        activeApiKey
      );

      const parsed = parseGeminiJson(response.text || '{}');
      const approved = Boolean(parsed?.approved);
      const allowedCategories = new Set(['clean', 'incomplete', 'inaccurate', 'inappropriate', 'spam', 'broken_link']);
      const rawCat = String(parsed?.category || (approved ? 'clean' : 'incomplete')).trim().toLowerCase();
      const category = allowedCategories.has(rawCat) ? rawCat : (approved ? 'clean' : 'incomplete');
      const reasonKu = String(parsed?.reasonKu || '').trim() ||
        (approved
          ? 'بابەت یێ دروست و گونجایە و چ کێشە تێدا نینن.'
          : 'پێدڤییە ئەدمین پێداچوونێ ل ڤی بابەتی بکەتن.');

      return res.json({
        success: true,
        approved,
        category,
        reasonKu
      });
    } catch (err: any) {
      console.error('Error in /api/ai/moderate-submission:', err);
      const status = typeof err?.status === 'number' ? err.status : 500;
      return res.status(status >= 400 && status < 600 ? status : 500).json({
        success: false,
        error: err?.message || 'نەشیا پێداچوونا AI ئەنجام بدەت.'
      });
    }
  });

  // =========================================================================
  // UNIVERSAL FILE TEXT EXTRACTOR FOR SUBJECT AI CHAT (DOCX/PPTX/XLSX/ODT/TEXT)
  // =========================================================================
  function extractTextFromZipBuffer(buf: Buffer): string {
    const texts: string[] = [];
    let offset = 0;
    while (offset + 30 <= buf.length) {
      if (buf.readUInt32LE(offset) !== 0x04034b50) {
        offset++;
        continue;
      }
      const compressionMethod = buf.readUInt16LE(offset + 8);
      const compressedSize = buf.readUInt32LE(offset + 18);
      const nameLen = buf.readUInt16LE(offset + 26);
      const extraLen = buf.readUInt16LE(offset + 28);
      const dataStart = offset + 30 + nameLen + extraLen;
      const entryName = buf.subarray(offset + 30, offset + 30 + nameLen).toString('utf8');
      if (compressedSize > 0 && dataStart + compressedSize <= buf.length) {
        const lowerName = entryName.toLowerCase();
        const isReadableXml =
          (lowerName.endsWith('.xml') || lowerName.endsWith('.txt') || lowerName.endsWith('.html')) &&
          (lowerName.includes('document') ||
            lowerName.includes('slide') ||
            lowerName.includes('sharedstrings') ||
            lowerName.includes('sheet') ||
            lowerName.includes('content') ||
            lowerName.includes('notes') ||
            !lowerName.includes('theme'));
        if (isReadableXml) {
          try {
            const rawSlice = buf.subarray(dataStart, dataStart + compressedSize);
            const contentBuf =
              compressionMethod === 8
                ? zlib.inflateRawSync(rawSlice)
                : compressionMethod === 0
                ? rawSlice
                : null;
            if (contentBuf) {
              const xmlStr = contentBuf.toString('utf8');
              const stripped = xmlStr
                .replace(/<\/(w:p|a:p|text:p|tr|div|li|h[1-6]|p)>/gi, '\n')
                .replace(/<[^>]+>/g, ' ')
                .replace(/&amp;/g, '&')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&quot;/g, '"')
                .replace(/&#39;/g, "'")
                .replace(/[ \t]+/g, ' ')
                .replace(/\n{3,}/g, '\n\n')
                .trim();
              if (stripped) texts.push(stripped);
            }
          } catch (_e) {
            // Skip malformed/encrypted entry
          }
        }
        offset = dataStart + compressedSize;
      } else {
        offset += 30 + nameLen + extraLen;
      }
    }
    return texts.join('\n\n').slice(0, 80000);
  }

  app.post('/api/gemini/extract-file-text', express.json({ limit: '25mb' }), (req, res) => {
    try {
      const { fileName = '', base64Data = '' } = req.body || {};
      if (!base64Data || typeof base64Data !== 'string') {
        return res.status(400).json({ success: false, error: 'Missing file data' });
      }
      const cleanB64 = base64Data.replace(/^data:[^;]*;base64,/, '');
      const buf = Buffer.from(cleanB64, 'base64');
      let extracted = '';

      // Check ZIP/OOXML signature PK\x03\x04
      if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
        extracted = extractTextFromZipBuffer(buf);
      }
      if (!extracted) {
        // Fallback: decode UTF-8 / Latin readable text runs (strip binary control chars)
        const utf = buf.toString('utf8');
        const cleaned = utf
          .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/g, ' ')
          .replace(/[ \t]{2,}/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        extracted = cleaned.slice(0, 60000);
      }

      res.json({
        success: true,
        fileName,
        text: extracted
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err?.message || 'Failed to extract file text'
      });
    }
  });

  // =========================================================================
  // COMMUNITY POSTS, MODERATION, COMMENTS & IMAGE PERMISSIONS API
  // =========================================================================
  if (!fs.existsSync(COMMUNITY_UPLOADS_DIR)) {
    fs.mkdirSync(COMMUNITY_UPLOADS_DIR, { recursive: true });
  }
  app.use('/community-uploads', express.static(COMMUNITY_UPLOADS_DIR));

  const SERVER_POST_LANG_TAG_RE = /\s*\[\[lang:([a-z_]+)\]\]/gi;
  const normalizeCommunityPostLang = (raw?: any, fallback = 'ku_ba'): string => {
    const low = String(raw || '').trim().toLowerCase();
    if (!low) return fallback;
    if (low === 'all' || low === 'public' || low === 'global' || low === 'general' || low === 'گشتی' || low === 'عام') {
      return 'all';
    }
    return normalizeServerLang(low, fallback);
  };
  const extractServerPostLangTag = (text: string): { lang: string; text: string } => {
    let foundLang = '';
    const cleaned = String(text || '').replace(SERVER_POST_LANG_TAG_RE, (_, code) => {
      if (!foundLang && code) {
        const parsed = normalizeCommunityPostLang(code, '');
        if (parsed) foundLang = parsed;
      }
      return '';
    }).trim();
    return { lang: foundLang, text: cleaned };
  };

  app.get('/api/community-posts', (req, res) => {
    const store = readCommunityStore();
    const userId = String(req.query.userId || '').trim();
    const username = String(req.query.username || '').trim();
    const isAdmin = req.query.isAdmin === 'true';
    const rawLangFilter = String(req.query.lang || '').trim();
    const hasLangFilter = rawLangFilter && rawLangFilter !== 'all';
    const normalizedFilter = hasLangFilter ? normalizeServerLang(rawLangFilter, 'ku_ba') : '';

    const visiblePosts = store.posts
      .map(p => {
        const parsedTitle = extractServerPostLangTag(String(p.title || ''));
        const parsedContent = extractServerPostLangTag(String(p.content || ''));
        const tagLang = parsedContent.lang || parsedTitle.lang;
        const normLang = normalizeCommunityPostLang(tagLang || p.lang || p.dialect, 'ku_ba');
        return {
          ...p,
          title: parsedTitle.text,
          content: parsedContent.text,
          lang: normLang,
          dialect: normLang === 'all' ? 'all' : (p.dialect || serverLangToDialect(normLang))
        };
      })
      .filter(p => {
        if (hasLangFilter && p.lang !== 'all' && p.lang !== normalizedFilter) return false;
        if (isAdmin) return true;
        if (p.status === 'approved') return true;
        if (userId && String(p.author_id) === userId) return true;
        return false;
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    res.json({
      posts: visiblePosts,
      authorizedImageUsers: isAdmin ? store.authorizedImageUsers : [],
      canCurrentUserPostImages: isAdmin || isUserAuthorizedForImages(store, userId, username)
    });
  });

  app.post('/api/community-posts', (req, res) => {
    try {
      const store = readCommunityStore();
      const body = req.body || {};
      const userId = String(body.user_id || body.author_id || '').trim();
      const authorName = String(body.author_name || 'بەکارهێنەر').trim();
      const authorUsername = String(body.author_username || '').trim();
      const authorRole = String(body.author_role || 'student').trim();
      const isAdmin = Boolean(body.isAdmin === true || authorRole === 'admin');
      const parsedTitle = extractServerPostLangTag(String(body.title || ''));
      const parsedContent = extractServerPostLangTag(String(body.content || ''));
      const title = parsedTitle.text;
      const content = parsedContent.text;
      const rawImage = String(body.imageData || body.imageUrl || '').trim();
      const rawLink = String(body.link || '').trim();
      const rawLangInput = body.lang || body.dialect || parsedContent.lang || parsedTitle.lang || '';
      if (!String(rawLangInput).trim()) {
        return res.status(400).json({ error: 'تکایە دیار بکە کا ئەڤ بابەتە بۆ کیش زمانی یە.' });
      }
      const postLang = normalizeCommunityPostLang(rawLangInput, 'ku_ba');
      const postDialect = postLang === 'all' ? 'all' : serverLangToDialect(postLang);

      if (!userId) {
        return res.status(401).json({ error: 'تکایە سەرەتا بچۆ ژوور.' });
      }
      if (!title && !content) {
        return res.status(400).json({ error: 'تکایە ناڤونیشان یان دەقێ پۆستێ بنڤیسە.' });
      }

      const canPostImage = isAdmin || isUserAuthorizedForImages(store, userId, authorUsername);
      if (!canPostImage && rawImage) {
        return res.status(403).json({
          error: 'بتنی ئەدمین یان ئەو کەسێ ئەدمینی ڕێک پێ دایی دشێن وێنەی بەلاڤ بکەن؛ قوتابی بتنی دشێن نڤیسینێ بەلاڤ بکەن.'
        });
      }

      const postId = 'cp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      let finalImageUrl = '';
      if (canPostImage && rawImage) {
        if (rawImage.startsWith('data:image/')) {
          finalImageUrl = saveBase64PostImage(rawImage, postId);
        } else if (/^https?:\/\//i.test(rawImage) || rawImage.startsWith('/community-uploads/')) {
          finalImageUrl = rawImage;
        }
      }

      const finalLink = canPostImage ? rawLink : '';
      const now = Date.now();
      const newPost: CommunityPost = {
        id: postId,
        author_id: userId,
        author_name: authorName,
        author_username: authorUsername,
        author_role: isAdmin ? 'admin' : authorRole,
        lang: postLang,
        dialect: postDialect,
        title,
        content,
        imageUrl: finalImageUrl,
        link: finalLink,
        status: isAdmin ? 'approved' : 'pending',
        comments: [],
        createdAt: now,
        updatedAt: now
      };

      store.posts.unshift(newPost);
      writeCommunityStore(store);

      res.json({
        success: true,
        post: newPost,
        pendingReview: newPost.status === 'pending'
      });
    } catch (err: any) {
      console.error('Error creating community post:', err);
      res.status(500).json({ error: err.message || 'نەشیا پۆستی تۆمار بکەت.' });
    }
  });

  app.post('/api/community-posts/:id/moderate', (req, res) => {
    const store = readCommunityStore();
    const { id } = req.params;
    const { isAdmin, status } = req.body || {};
    if (!isAdmin) {
      return res.status(403).json({ error: 'بتنی ئەدمین دشێت پێداچوونێ بکەت.' });
    }
    if (status !== 'approved' && status !== 'rejected') {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const post = store.posts.find(p => p.id === id);
    if (!post) {
      return res.status(404).json({ error: 'پۆست نەهاتە دیتن.' });
    }
    post.status = status;
    post.updatedAt = Date.now();
    writeCommunityStore(store);
    res.json({ success: true, post });
  });

  app.delete('/api/community-posts/:id', (req, res) => {
    const store = readCommunityStore();
    const { id } = req.params;
    const userId = String((req.body && req.body.user_id) || req.query.userId || '').trim();
    const isAdmin = Boolean((req.body && req.body.isAdmin === true) || req.query.isAdmin === 'true');

    const idx = store.posts.findIndex(p => p.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'پۆست نەهاتە دیتن.' });
    }
    const target = store.posts[idx];
    if (!isAdmin && (!userId || String(target.author_id) !== userId)) {
      return res.status(403).json({ error: 'تۆ بتنی دشێی پۆستێن خۆ ژێببەی.' });
    }

    if (target.imageUrl && target.imageUrl.startsWith('/community-uploads/')) {
      const filePath = path.join(COMMUNITY_UPLOADS_DIR, path.basename(target.imageUrl));
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) {}
      }
    }

    store.posts.splice(idx, 1);
    writeCommunityStore(store);
    res.json({ success: true });
  });

  app.post('/api/community-posts/:id/comments', (req, res) => {
    const store = readCommunityStore();
    const { id } = req.params;
    const { user_id, author_name, author_role, role, text, content } = req.body || {};

    if (!user_id) {
      return res.status(401).json({ error: 'بۆ نڤیسینا کۆمێنتێ، تکایە سەرەتا بچۆ ژوور.' });
    }
    const cleanText = String(content || text || '').trim();
    if (!cleanText) {
      return res.status(400).json({ error: 'تکایە کۆمێنتا خۆ بنڤیسە.' });
    }

    const post = store.posts.find(p => p.id === id);
    if (!post) {
      return res.status(404).json({ error: 'پۆست نەهاتە دیتن.' });
    }
    if (post.status !== 'approved') {
      return res.status(403).json({ error: 'کۆمێنت بتنی ل سەر پۆستێن پەسەندکری ڤەکرینە.' });
    }

    const comment: CommunityComment = {
      id: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      author_id: String(user_id),
      author_name: String(author_name || 'بەکارهێنەر'),
      author_role: String(author_role || role || 'student'),
      text: cleanText,
      createdAt: Date.now()
    };

    post.comments = Array.isArray(post.comments) ? post.comments : [];
    post.comments.push(comment);
    post.updatedAt = Date.now();
    writeCommunityStore(store);
    res.json({ success: true, comment, post });
  });

  app.delete('/api/community-posts/:id/comments/:commentId', (req, res) => {
    const store = readCommunityStore();
    const { id, commentId } = req.params;
    const userId = String((req.body && req.body.user_id) || req.query.userId || '').trim();
    const isAdmin = Boolean((req.body && req.body.isAdmin === true) || req.query.isAdmin === 'true');

    const post = store.posts.find(p => p.id === id);
    if (!post) return res.status(404).json({ error: 'پۆست نەهاتە دیتن.' });
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const cIdx = comments.findIndex(c => c.id === commentId);
    if (cIdx === -1) return res.status(404).json({ error: 'کۆمێنت نەهاتە دیتن.' });

    if (!isAdmin && (!userId || String(comments[cIdx].author_id) !== userId)) {
      return res.status(403).json({ error: 'تۆ بتنی دشێی کۆمێنتا خۆ ژێببەی.' });
    }
    comments.splice(cIdx, 1);
    post.updatedAt = Date.now();
    writeCommunityStore(store);
    res.json({ success: true, post });
  });

  app.get('/api/community-posts/permissions', (req, res) => {
    const store = readCommunityStore();
    res.json({ authorizedImageUsers: store.authorizedImageUsers });
  });

  app.post('/api/community-posts/permissions', (req, res) => {
    const store = readCommunityStore();
    const { isAdmin, action, username, user_id, full_name, singleOnly } = req.body || {};
    if (!isAdmin) {
      return res.status(403).json({ error: 'بتنی ئەدمین دشێت دەسەڵاتێ بدەت.' });
    }
    const cleanUsername = String(username || '').trim();
    const cleanId = String(user_id || '').trim();

    if (action === 'revoke') {
      store.authorizedImageUsers = store.authorizedImageUsers.filter(u =>
        (cleanUsername ? u.username.toLowerCase() !== cleanUsername.toLowerCase() : true) &&
        (cleanId ? String(u.id || '') !== cleanId : true)
      );
    } else if (action === 'grant') {
      if (!cleanUsername && !cleanId) {
        return res.status(400).json({ error: 'تکایە یوزەرنەیم بنڤیسە.' });
      }
      const nextEntry: AuthorizedImageUser = {
        id: cleanId || undefined,
        username: cleanUsername,
        full_name: String(full_name || '').trim() || undefined,
        grantedAt: Date.now()
      };
      if (singleOnly) {
        store.authorizedImageUsers = [nextEntry];
      } else {
        const exists = store.authorizedImageUsers.some(
          u => u.username && cleanUsername && u.username.toLowerCase() === cleanUsername.toLowerCase()
        );
        if (!exists) {
          store.authorizedImageUsers.push(nextEntry);
        }
      }
    }
    writeCommunityStore(store);
    res.json({ success: true, authorizedImageUsers: store.authorizedImageUsers });
  });

  // Flashcards & Quizzes API Endpoints
  app.get('/api/flashcards', (req, res) => {
    res.json(readJsonStore(FLASHCARDS_FILE));
  });

  app.post('/api/flashcards', express.json({ limit: '5mb' }), (req, res) => {
    const card = req.body;
    if (!card || !card.front || !card.back) {
      return res.status(400).json({ error: 'Invalid flashcard data' });
    }
    const cards = readJsonStore(FLASHCARDS_FILE);
    const idx = cards.findIndex((c: any) => c.id === card.id);
    if (idx >= 0) {
      cards[idx] = card;
    } else {
      cards.unshift(card);
    }
    writeJsonStore(FLASHCARDS_FILE, cards);
    res.json({ success: true, card });
  });

  app.get('/api/quizzes', (req, res) => {
    res.json(readJsonStore(QUIZZES_FILE));
  });

  app.post('/api/quizzes', express.json({ limit: '5mb' }), (req, res) => {
    const quiz = req.body;
    if (!quiz || !quiz.question) {
      return res.status(400).json({ error: 'Invalid quiz data' });
    }
    const quizzes = readJsonStore(QUIZZES_FILE);
    const idx = quizzes.findIndex((q: any) => q.id === quiz.id);
    if (idx >= 0) {
      quizzes[idx] = quiz;
    } else {
      quizzes.unshift(quiz);
    }
    writeJsonStore(QUIZZES_FILE, quizzes);
    res.json({ success: true, quiz });
  });

  app.get('/api/malzamas', (req, res) => {
    res.json(readJsonStore(MALZAMAS_FILE));
  });

  app.post('/api/malzamas', express.json({ limit: '10mb' }), (req, res) => {
    const item = req.body;
    const items = readJsonStore(MALZAMAS_FILE);
    const idx = items.findIndex((i: any) => i.id === item.id);
    if (idx >= 0) items[idx] = item; else items.unshift(item);
    writeJsonStore(MALZAMAS_FILE, items);
    res.json({ success: true, item });
  });

  app.get('/api/videos', (req, res) => {
    res.json(readJsonStore(VIDEOS_FILE));
  });

  app.post('/api/videos', express.json({ limit: '5mb' }), (req, res) => {
    const item = req.body;
    const items = readJsonStore(VIDEOS_FILE);
    const idx = items.findIndex((i: any) => i.id === item.id);
    if (idx >= 0) items[idx] = item; else items.unshift(item);
    writeJsonStore(VIDEOS_FILE, items);
    res.json({ success: true, item });
  });

  // =========================================================================
  // ADMIN BROADCASTS, RICH ATTACHMENTS & REAL-TIME / LOCK-SCREEN WEB PUSH
  // =========================================================================
  if (!fs.existsSync(BROADCAST_UPLOADS_DIR)) {
    fs.mkdirSync(BROADCAST_UPLOADS_DIR, { recursive: true });
  }
  app.use('/broadcast-uploads', express.static(BROADCAST_UPLOADS_DIR));

  interface BroadcastAttachment {
    url: string;
    name: string;
    mimeType: string;
    size: number;
    kind: 'video' | 'audio' | 'image' | 'pdf' | 'word' | 'excel' | 'ppt' | 'archive' | 'file';
  }

  interface AdminBroadcast {
    id: string;
    title: string;
    text: string;
    link: string;
    deliveryMode: 'on_visit' | 'immediate';
    targetType: 'all' | 'role' | 'user';
    targetValue: string;
    attachments: BroadcastAttachment[];
    senderName: string;
    createdAt: number;
    pushStats?: {
      sent: number;
      failed: number;
      liveClients: number;
    };
  }

  interface StoredPushSubscription {
    endpoint: string;
    expirationTime?: number | null;
    keys: {
      p256dh: string;
      auth: string;
    };
    userId: string;
    username: string;
    role: string;
    userAgent: string;
    updatedAt: number;
  }

  function detectAttachmentKind(mimeType: string, fileName: string): BroadcastAttachment['kind'] {
    const mime = String(mimeType || '').toLowerCase();
    const ext = path.extname(String(fileName || '')).toLowerCase();
    if (mime.startsWith('video/') || ['.mp4', '.webm', '.mov', '.mkv', '.m4v', '.avi'].includes(ext)) return 'video';
    if (mime.startsWith('audio/') || ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.opus'].includes(ext)) return 'audio';
    if (mime.startsWith('image/') || ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.bmp'].includes(ext)) return 'image';
    if (mime === 'application/pdf' || ext === '.pdf') return 'pdf';
    if (mime.includes('wordprocessingml') || mime === 'application/msword' || ['.doc', '.docx', '.rtf', '.odt'].includes(ext)) return 'word';
    if (mime.includes('spreadsheetml') || mime === 'application/vnd.ms-excel' || ['.xls', '.xlsx', '.csv', '.ods'].includes(ext)) return 'excel';
    if (mime.includes('presentationml') || mime === 'application/vnd.ms-powerpoint' || ['.ppt', '.pptx', '.odp'].includes(ext)) return 'ppt';
    if (['.zip', '.rar', '.7z', '.tar', '.gz'].includes(ext)) return 'archive';
    return 'file';
  }

  function getOrCreateVapidKeys(): { publicKey: string; privateKey: string } {
    const envPub = String(process.env.VAPID_PUBLIC_KEY || '').trim();
    const envPriv = String(process.env.VAPID_PRIVATE_KEY || '').trim();
    if (envPub && envPriv) {
      return { publicKey: envPub, privateKey: envPriv };
    }
    try {
      if (fs.existsSync(VAPID_KEYS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(VAPID_KEYS_FILE, 'utf-8'));
        if (parsed && parsed.publicKey && parsed.privateKey) {
          return parsed;
        }
      }
    } catch (e) {}
    const generated = webPush.generateVAPIDKeys();
    try {
      fs.writeFileSync(VAPID_KEYS_FILE, JSON.stringify(generated, null, 2), 'utf-8');
    } catch (e) {}
    return generated;
  }

  const vapidKeys = getOrCreateVapidKeys();
  try {
    webPush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:admin@parwarda-chemistry.local',
      vapidKeys.publicKey,
      vapidKeys.privateKey
    );
  } catch (err) {
    console.warn('VAPID initialization warning:', err);
  }

  const broadcastUploadStorage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      if (!fs.existsSync(BROADCAST_UPLOADS_DIR)) {
        fs.mkdirSync(BROADCAST_UPLOADS_DIR, { recursive: true });
      }
      cb(null, BROADCAST_UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
      const unique = `bc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext || ''}`;
      cb(null, unique);
    }
  });

  const broadcastUpload = multer({
    storage: broadcastUploadStorage,
    limits: {
      fileSize: 100 * 1024 * 1024 // up to 100MB per attachment (videos, audio, PDFs, Office files)
    }
  });

  interface BroadcastWsMeta {
    userId: string;
    username: string;
    role: string;
  }
  const broadcastClients = new Map<WebSocket, BroadcastWsMeta>();

  function matchesBroadcastTarget(
    b: AdminBroadcast,
    target: { userId?: string; username?: string; role?: string }
  ): boolean {
    const tType = b.targetType || 'all';
    if (tType === 'all') return true;
    const tVal = String(b.targetValue || '').trim().toLowerCase();
    if (!tVal) return true;
    if (tType === 'role') {
      const userRole = String(target.role || 'student').trim().toLowerCase();
      return userRole === tVal;
    }
    if (tType === 'user') {
      const uid = String(target.userId || '').trim().toLowerCase();
      const uname = String(target.username || '').trim().toLowerCase();
      return (Boolean(uid) && uid === tVal) || (Boolean(uname) && uname === tVal);
    }
    return true;
  }

  function buildBroadcastPushSummary(b: AdminBroadcast): string {
    const cleanText = String(b.text || '').trim();
    if (cleanText) {
      return cleanText.length > 140 ? cleanText.slice(0, 137) + '...' : cleanText;
    }
    const atts = Array.isArray(b.attachments) ? b.attachments : [];
    if (atts.length > 0) {
      const labels = atts.map(a => a.name).slice(0, 2).join('، ');
      return `فایلەکا هاوپێچ هاتە هنارتن: ${labels}`;
    }
    if (b.link) return b.link;
    return 'پەیامەکێ نوو ژ ئەدمینی گەهشت.';
  }

  async function dispatchImmediateBroadcast(broadcast: AdminBroadcast) {
    let liveClients = 0;
    const wsPayload = JSON.stringify({ type: 'broadcast:new', broadcast });
    for (const [clientWs, meta] of broadcastClients.entries()) {
      if (clientWs.readyState === WebSocket.OPEN && matchesBroadcastTarget(broadcast, meta)) {
        try {
          clientWs.send(wsPayload);
          liveClients++;
        } catch (e) {}
      }
    }

    const subs: StoredPushSubscription[] = readJsonStore(PUSH_SUBSCRIPTIONS_FILE);
    const matchingSubs = subs.filter(s => matchesBroadcastTarget(broadcast, s));
    const pushPayload = JSON.stringify({
      type: 'admin_broadcast',
      broadcastId: broadcast.id,
      title: broadcast.title || 'ئاگەهداری ژ ئەدمینی 🔔',
      body: buildBroadcastPushSummary(broadcast),
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      url: `/index.html?broadcast=${encodeURIComponent(broadcast.id)}`,
      createdAt: broadcast.createdAt
    });

    let sent = 0;
    let failed = 0;
    const expiredEndpoints = new Set<string>();

    await Promise.all(
      matchingSubs.map(async (sub) => {
        try {
          await webPush.sendNotification(
            {
              endpoint: sub.endpoint,
              expirationTime: sub.expirationTime ?? null,
              keys: sub.keys
            },
            pushPayload,
            {
              TTL: 86400,
              urgency: 'high'
            }
          );
          sent++;
        } catch (err: any) {
          failed++;
          const statusCode = Number(err?.statusCode || 0);
          if (statusCode === 404 || statusCode === 410) {
            expiredEndpoints.add(sub.endpoint);
          }
        }
      })
    );

    if (expiredEndpoints.size > 0) {
      const cleaned = subs.filter(s => !expiredEndpoints.has(s.endpoint));
      writeJsonStore(PUSH_SUBSCRIPTIONS_FILE, cleaned);
    }

    return { sent, failed, liveClients };
  }

  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({ publicKey: vapidKeys.publicKey });
  });

  app.post('/api/push/subscribe', (req, res) => {
    try {
      const body = req.body || {};
      const subscription = body.subscription || body;
      if (!subscription || !subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
        return res.status(400).json({ error: 'Invalid push subscription payload' });
      }
      const subs: StoredPushSubscription[] = readJsonStore(PUSH_SUBSCRIPTIONS_FILE);
      const record: StoredPushSubscription = {
        endpoint: String(subscription.endpoint),
        expirationTime: subscription.expirationTime ?? null,
        keys: {
          p256dh: String(subscription.keys.p256dh),
          auth: String(subscription.keys.auth)
        },
        userId: String(body.userId || '').trim(),
        username: String(body.username || '').trim(),
        role: String(body.role || 'student').trim(),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
        updatedAt: Date.now()
      };
      const idx = subs.findIndex(s => s.endpoint === record.endpoint);
      if (idx >= 0) subs[idx] = record;
      else subs.push(record);
      writeJsonStore(PUSH_SUBSCRIPTIONS_FILE, subs);
      res.json({ success: true, totalSubscriptions: subs.length });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to store push subscription' });
    }
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const endpoint = String(req.body?.endpoint || '').trim();
    if (!endpoint) return res.json({ success: true });
    const subs: StoredPushSubscription[] = readJsonStore(PUSH_SUBSCRIPTIONS_FILE);
    const filtered = subs.filter(s => s.endpoint !== endpoint);
    writeJsonStore(PUSH_SUBSCRIPTIONS_FILE, filtered);
    res.json({ success: true });
  });

  app.post('/api/broadcasts/upload', broadcastUpload.array('files', 10), (req, res) => {
    try {
      const uploadedFiles = Array.isArray(req.files) ? req.files : [];
      if (uploadedFiles.length === 0) {
        return res.status(400).json({ error: 'چ فایل نەهاتینە هەلبژارتن.' });
      }
      const files: BroadcastAttachment[] = uploadedFiles.map((f: any) => {
        let originalName = f.originalname || f.filename;
        try {
          originalName = Buffer.from(originalName, 'latin1').toString('utf8');
        } catch (e) {}
        return {
          url: `/broadcast-uploads/${f.filename}`,
          name: originalName,
          mimeType: f.mimetype || 'application/octet-stream',
          size: Number(f.size || 0),
          kind: detectAttachmentKind(f.mimetype, originalName)
        };
      });
      res.json({ success: true, files });
    } catch (err: any) {
      console.error('Broadcast file upload error:', err);
      res.status(500).json({ error: err.message || 'ئەپلودکرنا فایلی سەرنەگرت.' });
    }
  });

  app.get('/api/broadcasts', (req, res) => {
    const isAdmin = req.query.isAdmin === 'true';
    const userId = String(req.query.userId || '').trim();
    const username = String(req.query.username || '').trim();
    const role = String(req.query.role || 'student').trim();

    const allBroadcasts: AdminBroadcast[] = readJsonStore(BROADCASTS_FILE);
    const visible = (isAdmin
      ? allBroadcasts
      : allBroadcasts.filter(b => matchesBroadcastTarget(b, { userId, username, role }))
    ).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const subs: StoredPushSubscription[] = isAdmin ? readJsonStore(PUSH_SUBSCRIPTIONS_FILE) : [];
    res.json({
      broadcasts: visible,
      stats: isAdmin ? {
        totalBroadcasts: allBroadcasts.length,
        totalSubscriptions: subs.length,
        liveClients: broadcastClients.size
      } : undefined
    });
  });

  app.post('/api/broadcasts', async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.isAdmin) {
        return res.status(403).json({ error: 'بتنی ئەدمین دشێت ریسالان بنێریت.' });
      }
      const title = String(body.title || '').trim();
      const text = String(body.text || '').trim();
      const link = String(body.link || '').trim();
      const deliveryMode: 'on_visit' | 'immediate' = body.deliveryMode === 'immediate' ? 'immediate' : 'on_visit';
      const targetType: 'all' | 'role' | 'user' =
        body.targetType === 'role' ? 'role' : (body.targetType === 'user' ? 'user' : 'all');
      const targetValue = String(body.targetValue || '').trim();
      const senderName = String(body.senderName || 'ئەدمینێ گشتی').trim();
      const attachments: BroadcastAttachment[] = Array.isArray(body.attachments)
        ? body.attachments.filter((a: any) => a && a.url).map((a: any) => ({
            url: String(a.url),
            name: String(a.name || 'فایل'),
            mimeType: String(a.mimeType || 'application/octet-stream'),
            size: Number(a.size || 0),
            kind: detectAttachmentKind(a.mimeType, a.name)
          }))
        : [];

      if (!title && !text && !link && attachments.length === 0) {
        return res.status(400).json({ error: 'تکایە ناڤونیشان، نڤیسین، لینک، یان فایلەکێ بنڤیسە/زێدە بکە.' });
      }
      if (targetType === 'user' && !targetValue) {
        return res.status(400).json({ error: 'تکایە یوزەرنەیم یان ID یا بەکارهێنەری بنڤیسە.' });
      }

      const broadcast: AdminBroadcast = {
        id: 'bc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        title: title || 'پەیام ژ ئەدمینی',
        text,
        link,
        deliveryMode,
        targetType,
        targetValue,
        attachments,
        senderName,
        createdAt: Date.now()
      };

      if (deliveryMode === 'immediate') {
        broadcast.pushStats = await dispatchImmediateBroadcast(broadcast);
      }

      const store: AdminBroadcast[] = readJsonStore(BROADCASTS_FILE);
      store.unshift(broadcast);
      writeJsonStore(BROADCASTS_FILE, store);

      res.json({ success: true, broadcast });
    } catch (err: any) {
      console.error('Error creating broadcast:', err);
      res.status(500).json({ error: err.message || 'نەشیا ریسالێ بنێریت.' });
    }
  });

  app.post('/api/broadcasts/:id/resend', async (req, res) => {
    try {
      const { id } = req.params;
      const isAdmin = Boolean(req.body?.isAdmin);
      if (!isAdmin) {
        return res.status(403).json({ error: 'بتنی ئەدمین دشێت دوبارە بنێریت.' });
      }
      const store: AdminBroadcast[] = readJsonStore(BROADCASTS_FILE);
      const target = store.find(b => b.id === id);
      if (!target) {
        return res.status(404).json({ error: 'ریسال نەهاتە دیتن.' });
      }
      target.pushStats = await dispatchImmediateBroadcast(target);
      writeJsonStore(BROADCASTS_FILE, store);
      res.json({ success: true, broadcast: target, pushStats: target.pushStats });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'دوبارە هنارتن سەرنەگرت.' });
    }
  });

  app.delete('/api/broadcasts/:id', (req, res) => {
    const { id } = req.params;
    const isAdmin = Boolean(req.body?.isAdmin === true || req.query.isAdmin === 'true');
    if (!isAdmin) {
      return res.status(403).json({ error: 'بتنی ئەدمین دشێت ژێببەت.' });
    }
    const store: AdminBroadcast[] = readJsonStore(BROADCASTS_FILE);
    const idx = store.findIndex(b => b.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'ریسال نەهاتە دیتن.' });
    }
    const removed = store[idx];
    if (Array.isArray(removed.attachments)) {
      removed.attachments.forEach(att => {
        if (att.url && att.url.startsWith('/broadcast-uploads/')) {
          const fullPath = path.join(BROADCAST_UPLOADS_DIR, path.basename(att.url));
          if (fs.existsSync(fullPath)) {
            try { fs.unlinkSync(fullPath); } catch (e) {}
          }
        }
      });
    }
    store.splice(idx, 1);
    writeJsonStore(BROADCASTS_FILE, store);

    const delMsg = JSON.stringify({ type: 'broadcast:deleted', id });
    for (const clientWs of broadcastClients.keys()) {
      if (clientWs.readyState === WebSocket.OPEN) {
        try { clientWs.send(delMsg); } catch (e) {}
      }
    }
    res.json({ success: true });
  });

  // =========================================================================
  // ADMIN DYNAMIC CUSTOM SECTIONS & ITEMS API
  // =========================================================================
  app.get('/api/custom-sections', (_req, res) => {
    const sections = readJsonStore(CUSTOM_SECTIONS_FILE);
    res.json({ success: true, sections });
  });

  app.post('/api/custom-sections', (req, res) => {
    try {
      const isAdmin = Boolean(req.body?.isAdmin);
      if (!isAdmin) {
        return res.status(403).json({ error: 'بتنی ئەدمین دشێت بەشا زێدە یان بگۆڕیت.' });
      }
      const raw = req.body?.section || req.body || {};
      const title = String(raw.title || '').trim();
      if (!title) {
        return res.status(400).json({ error: 'ناڤێ بەشی پێویستە.' });
      }
      const allowedModes = new Set(['flashcards', 'quizzes', 'summary', 'malzama']);
      const mode = allowedModes.has(String(raw.mode)) ? String(raw.mode) : 'flashcards';
      const id = String(raw.id || `csec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const sectionObj = {
        id,
        title,
        icon: String(raw.icon || 'fa-layer-group').trim(),
        color: String(raw.color || '#2563eb').trim(),
        mode,
        scope: String(raw.scope || 'subject').trim(),
        grade: String(raw.grade || '').trim(),
        subjectId: String(raw.subjectId || '').trim(),
        subjectName: String(raw.subjectName || '').trim(),
        lang: String(raw.lang || 'all').trim(),
        createdAt: Number(raw.createdAt || Date.now()),
        updatedAt: Date.now()
      };
      const store = readJsonStore(CUSTOM_SECTIONS_FILE);
      const idx = store.findIndex((s: any) => String(s.id) === id);
      if (idx >= 0) {
        store[idx] = { ...store[idx], ...sectionObj };
      } else {
        store.push(sectionObj);
      }
      writeJsonStore(CUSTOM_SECTIONS_FILE, store);
      res.json({ success: true, section: sectionObj });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'نەشیا بەشێ نوو تۆمار بکەت.' });
    }
  });

  app.delete('/api/custom-sections/:id', (req, res) => {
    const isAdmin = Boolean(req.body?.isAdmin === true || req.query.isAdmin === 'true');
    if (!isAdmin) {
      return res.status(403).json({ error: 'بتنی ئەدمین دشێت بەشی ژێببەت.' });
    }
    const targetId = String(req.params.id || '');
    const sections = readJsonStore(CUSTOM_SECTIONS_FILE);
    const nextSections = sections.filter((s: any) => String(s.id) !== targetId);
    writeJsonStore(CUSTOM_SECTIONS_FILE, nextSections);

    const items = readJsonStore(CUSTOM_SECTION_ITEMS_FILE);
    const nextItems = items.filter((it: any) => String(it.sectionId) !== targetId);
    writeJsonStore(CUSTOM_SECTION_ITEMS_FILE, nextItems);

    res.json({ success: true });
  });

  app.get('/api/custom-sections/:sectionId/items', (req, res) => {
    const sectionId = String(req.params.sectionId || '');
    const allItems = readJsonStore(CUSTOM_SECTION_ITEMS_FILE);
    const items = sectionId === 'all'
      ? allItems
      : allItems.filter((it: any) => String(it.sectionId) === sectionId);
    res.json({ success: true, items });
  });

  app.post('/api/custom-sections/:sectionId/items', (req, res) => {
    try {
      const sectionId = String(req.params.sectionId || '');
      const raw = req.body?.item || req.body || {};
      const itemId = String(raw.id || `csi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const itemObj = {
        ...raw,
        id: itemId,
        sectionId,
        createdAt: Number(raw.createdAt || Date.now()),
        updatedAt: Date.now()
      };
      const items = readJsonStore(CUSTOM_SECTION_ITEMS_FILE);
      const idx = items.findIndex((it: any) => String(it.id) === itemId);
      if (idx >= 0) {
        items[idx] = { ...items[idx], ...itemObj };
      } else {
        items.unshift(itemObj);
      }
      writeJsonStore(CUSTOM_SECTION_ITEMS_FILE, items);
      res.json({ success: true, item: itemObj });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'نەشیا ناڤەرۆکێ تۆمار بکەت.' });
    }
  });

  app.delete('/api/custom-sections/:sectionId/items/:itemId', (req, res) => {
    const sectionId = String(req.params.sectionId || '');
    const itemId = String(req.params.itemId || '');
    const items = readJsonStore(CUSTOM_SECTION_ITEMS_FILE);
    const nextItems = items.filter((it: any) => !(String(it.id) === itemId && (!sectionId || sectionId === 'all' || String(it.sectionId) === sectionId)));
    writeJsonStore(CUSTOM_SECTION_ITEMS_FILE, nextItems);
    res.json({ success: true });
  });

  // =========================================================================
  // ADMIN SECONDARY LEARNING TOOLS (UPLOAD HTML/FILES, EDIT, DELETE)
  // =========================================================================
  if (!fs.existsSync(LEARNING_TOOLS_UPLOADS_DIR)) {
    fs.mkdirSync(LEARNING_TOOLS_UPLOADS_DIR, { recursive: true });
  }
  app.use('/learning-tools-uploads', express.static(LEARNING_TOOLS_UPLOADS_DIR, {
    dotfiles: 'deny',
    index: false,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');
    }
  }));

  interface LearningToolItem {
    id: string;
    title: string;
    description: string;
    icon: string;
    color: string;
    fileUrl: string;
    fileName: string;
    createdAt: number;
    updatedAt: number;
  }

  const DEFAULT_LEARNING_TOOLS: LearningToolItem[] = [
    {
      id: 'tool_peyvin_alfa',
      title: 'پەیڤین - زیرەکێ کورد',
      description: 'زیرەکێ کورد یێ دەنگی و وێنەیی ب AI، مامۆستایێ زیرەک، فێربوونا زمانان و تەجوید',
      icon: 'fa-robot',
      color: '#7c3aed',
      fileUrl: '/assets/aistudio/alfa_44d4d18f.html',
      fileName: 'alfa_44d4d18f.html',
      createdAt: 1700000000000,
      updatedAt: 1700000000000
    }
  ];

  function readLearningToolsStore(): LearningToolItem[] {
    try {
      if (!fs.existsSync(LEARNING_TOOLS_FILE)) {
        writeJsonStore(LEARNING_TOOLS_FILE, DEFAULT_LEARNING_TOOLS);
        return DEFAULT_LEARNING_TOOLS.slice();
      }
      const data = JSON.parse(fs.readFileSync(LEARNING_TOOLS_FILE, 'utf-8'));
      if (Array.isArray(data)) return data;
    } catch (e) {
      console.error('Failed to read learning-tools.json:', e);
    }
    return [];
  }

  const CF_WORKER_AUTH_URL = 'https://parwarda-api.hussein-zebary-chemistry96.workers.dev';
  const adminVerifyCache = new Map<string, { isAdmin: boolean; userId: string; expiresAt: number }>();

  async function verifyAdminRequest(req: express.Request): Promise<{ ok: boolean; status: number; error?: string; userId?: string }> {
    const authHeader = String(req.headers.authorization || '').trim();
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = match ? match[1].trim() : '';
    if (!token) {
      return { ok: false, status: 401, error: 'تکایە وەک ئەدمین بچۆ ژوور.' };
    }
    const now = Date.now();
    const cached = adminVerifyCache.get(token);
    if (cached && cached.expiresAt > now) {
      return cached.isAdmin
        ? { ok: true, status: 200, userId: cached.userId }
        : { ok: false, status: 403, error: 'تەنێ ئەدمین دشێت ڤی کاری بکەتن.' };
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const resp = await fetch(`${CF_WORKER_AUTH_URL}/api/me`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!resp.ok) {
        adminVerifyCache.set(token, { isAdmin: false, userId: '', expiresAt: now + 10_000 });
        return { ok: false, status: resp.status === 401 ? 401 : 403, error: 'ناسنامەیا ئەدمینی پەسەند نەبوو.' };
      }
      const data: any = await resp.json().catch(() => ({}));
      const u = data?.user || data || {};
      const role = String(u.role || '').toLowerCase();
      const isAdmin = role === 'admin' || u.isAdmin === true;
      const userId = String(u.id || u.user_id || u.username || '');
      adminVerifyCache.set(token, { isAdmin, userId, expiresAt: now + 60_000 });
      return isAdmin
        ? { ok: true, status: 200, userId }
        : { ok: false, status: 403, error: 'تەنێ ئەدمین دشێت ڤی کاری بکەتن.' };
    } catch (err) {
      return { ok: false, status: 503, error: 'نەشیا پشکنینا ئەکاونتا ئەدمینی بکەتن.' };
    }
  }

  function sanitizeToolIcon(rawIcon: any): string {
    const s = String(rawIcon || '').trim();
    return /^fa-[a-z0-9-]+$/i.test(s) ? s : 'fa-rocket';
  }

  function sanitizeToolColor(rawColor: any): string {
    const s = String(rawColor || '').trim();
    return /^#[0-9a-f]{3,8}$/i.test(s) ? s : '#7c3aed';
  }

  function sanitizeToolFileUrl(rawUrl: any): string {
    const s = String(rawUrl || '').trim();
    if (!s || s.includes('..')) return '';
    if (s.startsWith('/learning-tools-uploads/') || s.startsWith('/assets/aistudio/')) {
      return s;
    }
    if (/^https?:\/\//i.test(s)) {
      return s;
    }
    return '';
  }

  function deleteUploadedToolFileIfLocal(fileUrl: string) {
    if (!fileUrl || !fileUrl.startsWith('/learning-tools-uploads/')) return;
    const baseName = path.basename(fileUrl);
    if (!baseName) return;
    const baseDir = path.resolve(LEARNING_TOOLS_UPLOADS_DIR);
    const resolved = path.resolve(baseDir, baseName);
    if (!resolved.startsWith(baseDir + path.sep)) return;
    if (fs.existsSync(resolved)) {
      try { fs.unlinkSync(resolved); } catch (e) {}
    }
  }

  const ALLOWED_TOOL_EXTS = new Set(['.html', '.htm', '.pdf', '.txt', '.png', '.jpg', '.jpeg', '.webp']);
  const learningToolUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => {
        if (!fs.existsSync(LEARNING_TOOLS_UPLOADS_DIR)) {
          fs.mkdirSync(LEARNING_TOOLS_UPLOADS_DIR, { recursive: true });
        }
        cb(null, LEARNING_TOOLS_UPLOADS_DIR);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const safeExt = ALLOWED_TOOL_EXTS.has(ext) ? ext : '.html';
        const unique = `tool_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${safeExt}`;
        cb(null, unique);
      }
    }),
    limits: {
      fileSize: 25 * 1024 * 1024
    },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (!ALLOWED_TOOL_EXTS.has(ext)) {
        cb(new Error('جۆرێ فایلی رێپێدای نینە. تکایە HTML یان PDF/وێنە هەلبژێرە.'));
        return;
      }
      cb(null, true);
    }
  });

  app.get('/api/learning-tools', (_req, res) => {
    const tools = readLearningToolsStore();
    res.json({ success: true, tools });
  });

  app.get('/api/learning-tools/fetch-html', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl || rawUrl.includes('..')) {
      return res.status(400).json({ error: 'Invalid url' });
    }
    try {
      if (rawUrl.startsWith('/learning-tools-uploads/')) {
        const baseName = path.basename(rawUrl);
        const baseDir = path.resolve(LEARNING_TOOLS_UPLOADS_DIR);
        const resolved = path.resolve(baseDir, baseName);
        if (!resolved.startsWith(baseDir + path.sep) || !fs.existsSync(resolved)) {
          return res.status(404).json({ error: 'Not found' });
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(fs.readFileSync(resolved, 'utf-8'));
      }
      if (rawUrl.startsWith('/assets/aistudio/')) {
        const baseName = path.basename(rawUrl);
        const baseDir = path.resolve(path.join(__dirname, 'public', 'assets', 'aistudio'));
        const resolved = path.resolve(baseDir, baseName);
        if (!resolved.startsWith(baseDir + path.sep) || !fs.existsSync(resolved)) {
          return res.status(404).json({ error: 'Not found' });
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(fs.readFileSync(resolved, 'utf-8'));
      }
      if (/^https:\/\//i.test(rawUrl)) {
        const parsed = new URL(rawUrl);
        const host = parsed.hostname.toLowerCase();
        const isAllowedHost = host === 'parwarda-api.hussein-zebary-chemistry96.workers.dev' || host.endsWith('.r2.dev');
        if (!isAllowedHost) {
          return res.status(403).json({ error: 'Host not allowed' });
        }
        const upstream = await fetch(parsed.toString(), { headers: { Accept: 'text/html,*/*' } });
        if (!upstream.ok) {
          return res.status(upstream.status).json({ error: 'Upstream error' });
        }
        const html = await upstream.text();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
      }
      return res.status(400).json({ error: 'Unsupported url' });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Fetch error' });
    }
  });

  app.post('/api/learning-tools/upload', async (req, res) => {
    const auth = await verifyAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }
    learningToolUpload.single('file')(req, res, (err: any) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'ئەپلۆدکرنا فایلی سەرنەگرت.' });
      }
      const f = (req as any).file;
      if (!f) {
        return res.status(400).json({ error: 'چ فایل نەهاتینە هەلبژارتن.' });
      }
      let originalName = f.originalname || f.filename;
      try {
        originalName = Buffer.from(originalName, 'latin1').toString('utf8');
      } catch (e) {}
      res.json({
        success: true,
        fileUrl: `/learning-tools-uploads/${f.filename}`,
        fileName: originalName,
        size: Number(f.size || 0)
      });
    });
  });

  app.post('/api/learning-tools', async (req, res) => {
    const auth = await verifyAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }
    try {
      const body = req.body || {};
      const title = String(body.title || '').trim().slice(0, 150);
      const description = String(body.description || '').trim().slice(0, 400);
      const fileUrl = sanitizeToolFileUrl(body.fileUrl);
      const fileName = String(body.fileName || '').trim().slice(0, 200);
      if (!title) {
        return res.status(400).json({ error: 'تکایە ناڤونیشانێ بەشی بنڤیسە.' });
      }
      if (!fileUrl) {
        return res.status(400).json({ error: 'تکایە فایلەکێ ئەپلۆد بکە.' });
      }
      const now = Date.now();
      const newTool: LearningToolItem = {
        id: `tool_${now}_${crypto.randomBytes(3).toString('hex')}`,
        title,
        description,
        icon: sanitizeToolIcon(body.icon),
        color: sanitizeToolColor(body.color),
        fileUrl,
        fileName: fileName || path.basename(fileUrl),
        createdAt: now,
        updatedAt: now
      };
      const store = readLearningToolsStore();
      store.push(newTool);
      writeJsonStore(LEARNING_TOOLS_FILE, store);
      res.json({ success: true, tool: newTool, tools: store });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'نەشیا بەشێ نوو تۆمار بکەت.' });
    }
  });

  app.put('/api/learning-tools/:id', async (req, res) => {
    const auth = await verifyAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }
    try {
      const targetId = String(req.params.id || '').trim();
      const store = readLearningToolsStore();
      const idx = store.findIndex(t => String(t.id) === targetId);
      if (idx === -1) {
        return res.status(404).json({ error: 'بەش نەهاتە دیتن.' });
      }
      const body = req.body || {};
      const existing = store[idx];
      const title = body.title !== undefined ? String(body.title).trim().slice(0, 150) : existing.title;
      if (!title) {
        return res.status(400).json({ error: 'تکایە ناڤونیشانێ بەشی بنڤیسە.' });
      }
      const description = body.description !== undefined ? String(body.description).trim().slice(0, 400) : existing.description;
      const nextFileUrl = body.fileUrl !== undefined ? sanitizeToolFileUrl(body.fileUrl) : existing.fileUrl;
      if (!nextFileUrl) {
        return res.status(400).json({ error: 'لینک یان فایل دروست نینە.' });
      }
      if (nextFileUrl !== existing.fileUrl) {
        deleteUploadedToolFileIfLocal(existing.fileUrl);
      }
      const updated: LearningToolItem = {
        ...existing,
        title,
        description,
        icon: body.icon !== undefined ? sanitizeToolIcon(body.icon) : existing.icon,
        color: body.color !== undefined ? sanitizeToolColor(body.color) : existing.color,
        fileUrl: nextFileUrl,
        fileName: body.fileName !== undefined ? String(body.fileName).trim().slice(0, 200) : existing.fileName,
        updatedAt: Date.now()
      };
      store[idx] = updated;
      writeJsonStore(LEARNING_TOOLS_FILE, store);
      res.json({ success: true, tool: updated, tools: store });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'نەشیا تەعدیل بکەتن.' });
    }
  });

  app.delete('/api/learning-tools/:id', async (req, res) => {
    const auth = await verifyAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }
    const targetId = String(req.params.id || '').trim();
    const store = readLearningToolsStore();
    const idx = store.findIndex(t => String(t.id) === targetId);
    if (idx === -1) {
      return res.status(404).json({ error: 'بەش نەهاتە دیتن.' });
    }
    const removed = store[idx];
    deleteUploadedToolFileIfLocal(removed.fileUrl);
    store.splice(idx, 1);
    writeJsonStore(LEARNING_TOOLS_FILE, store);
    res.json({ success: true, tools: store });
  });

  // =========================================================================
  // VITE DEV MIDDLEWARE OR STATIC SERVING
  // =========================================================================
  if (process.env.NODE_ENV === 'production') {
    app.use('/api', (_req, res) => {
      res.status(404).json({ error: 'API route not found' });
    });
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const broadcastWss = new WebSocketServer({ noServer: true });

  broadcastWss.on('connection', (clientWs, req) => {
    const meta: BroadcastWsMeta = { userId: '', username: '', role: 'student' };
    try {
      const parsed = new URL(req?.url || '', 'http://localhost');
      meta.userId = String(parsed.searchParams.get('userId') || '').trim();
      meta.username = String(parsed.searchParams.get('username') || '').trim();
      meta.role = String(parsed.searchParams.get('role') || 'student').trim();
    } catch (e) {}
    broadcastClients.set(clientWs, meta);

    clientWs.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === 'hello') {
          broadcastClients.set(clientWs, {
            userId: String(msg.userId || meta.userId || '').trim(),
            username: String(msg.username || meta.username || '').trim(),
            role: String(msg.role || meta.role || 'student').trim()
          });
        } else if (msg?.type === 'ping') {
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
          }
        }
      } catch (e) {}
    });

    clientWs.on('close', () => {
      broadcastClients.delete(clientWs);
    });
    clientWs.on('error', () => {
      broadcastClients.delete(clientWs);
    });
  });

  server.on('upgrade', (request, socket, head) => {
    let pathname = '';
    try {
      pathname = new URL(request.url || '', 'http://localhost').pathname;
    } catch (e) {
      socket.destroy();
      return;
    }
    if (pathname === '/api/gemini/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (pathname === '/api/broadcasts/live') {
      broadcastWss.handleUpgrade(request, socket, head, (ws) => {
        broadcastWss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (clientWs, req) => {
    let customWsKey = '';
    try {
      const parsedWsUrl = new URL(req?.url || '', 'http://localhost');
      customWsKey = String(parsedWsUrl.searchParams.get('customKey') || '').trim();
    } catch (e) {}
    const apiKey = (customWsKey && customWsKey !== 'server-proxy')
      ? customWsKey
      : resolveRequestGeminiApiKey(req?.headers);
    if (!apiKey) {
      clientWs.send(JSON.stringify({ error: { message: 'GEMINI_API_KEY is not configured on the server.' } }));
      clientWs.close(1011, 'Server key missing');
      return;
    }

    const upstreamUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(apiKey)}`;
    const upstreamWs = new WebSocket(upstreamUrl, {
      headers: { 'User-Agent': 'aistudio-build' }
    });

    const pendingMessages: Array<{ data: any; isBinary: boolean }> = [];
    let upstreamOpen = false;

    upstreamWs.on('open', () => {
      upstreamOpen = true;
      while (pendingMessages.length > 0) {
        const msg = pendingMessages.shift();
        if (msg && upstreamWs.readyState === WebSocket.OPEN) {
          upstreamWs.send(msg.data, { binary: msg.isBinary });
        }
      }
    });

    upstreamWs.on('message', (data, isBinary) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(data, { binary: isBinary });
      }
    });

    upstreamWs.on('error', (err) => {
      console.error('Gemini Live upstream WebSocket error:', err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: { message: err.message || 'Upstream connection error' } }));
        clientWs.close(1011, 'Upstream error');
      }
    });

    upstreamWs.on('close', (code, reason) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close(code || 1000, reason?.toString() || '');
      }
    });

    clientWs.on('message', (data, isBinary) => {
      if (upstreamOpen && upstreamWs.readyState === WebSocket.OPEN) {
        upstreamWs.send(data, { binary: isBinary });
      } else if (upstreamWs.readyState === WebSocket.CONNECTING) {
        pendingMessages.push({ data, isBinary });
      }
    });

    clientWs.on('close', () => {
      if (upstreamWs.readyState === WebSocket.OPEN || upstreamWs.readyState === WebSocket.CONNECTING) {
        upstreamWs.close();
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Server failed to start:', err);
});
