import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const GARMENT_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    safe: {
      type: 'boolean',
      description: 'True only if the photo is appropriate, modest, non-explicit, and safe to store in a family-friendly wardrobe app.',
    },
    isClothing: {
      type: 'boolean',
      description: 'True if the photo clearly depicts clothing, footwear, or fashion accessories.',
    },
    safetyReason: {
      type: 'string',
      description: 'Brief, neutral, non-judgmental message if safe is false or isClothing is false. Empty string when approved.',
    },
    title: {
      type: 'string',
      description: 'Short 2-5 word product title, e.g. Ivory Linen Button-Down.',
    },
    category: {
      type: 'string',
      enum: ['tops', 'bottoms', 'dresses', 'ethnic', 'outerwear', 'shoes', 'accessories'],
    },
    color: {
      type: 'string',
      description: 'Primary color name in Title Case, e.g. Ivory, Cobalt, Marigold, Olive.',
    },
    secondaryColor: {
      type: 'string',
      description: 'Secondary accent color if clearly present, otherwise empty string.',
    },
    pattern: {
      type: 'string',
      description: 'Pattern in Title Case: Solid, Striped, Floral, Checked, Printed, Embroidered, Textured, or Graphic.',
    },
    fabric: {
      type: 'string',
      description: 'Likely material or fabric, e.g. Cotton, Linen, Denim, Silk, Knit, Wool, Leather, Canvas, or Synthetic.',
    },
    seasons: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['Spring', 'Summer', 'Autumn', 'Winter', 'All Seasons'],
      },
      description: '1 to 4 best seasons for wearing this item.',
    },
    occasions: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['Casual', 'Work', 'College', 'Party', 'Festive', 'Wedding', 'Date Night', 'Travel', 'Athleisure'],
      },
      description: '1 to 5 suitable occasions.',
    },
    notes: {
      type: 'string',
      description: 'One short upbeat styling tip focusing solely on the garment itself (never commenting on any body).',
    },
  },
  required: [
    'safe',
    'isClothing',
    'safetyReason',
    'title',
    'category',
    'color',
    'secondaryColor',
    'pattern',
    'fabric',
    'seasons',
    'occasions',
    'notes',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'stylespin' });
  });

  app.post('/api/analyze-garment', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
      };

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Gemini API key is not configured. Please check Settings > Secrets.',
        });
      }

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'Image data is required.' });
      }

      const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
      const safeMime = mimeType && allowedMimeTypes.has(mimeType) ? mimeType : 'image/jpeg';

      // Strip data URL prefix if client sent one
      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1] || ''
        : imageBase64;

      if (!cleanBase64 || cleanBase64.length > 9_000_000) {
        return res.status(400).json({ error: 'Invalid or oversized image payload.' });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are StyleSpin, an inclusive, friendly wardrobe cataloging assistant. ' +
          'Inspect the uploaded image for two things: ' +
          '(1) Safety: set safe=false if the image contains nudity, sexually explicit content, revealing underwear-only photos, hate symbols, or inappropriate material. ' +
          'If unsafe, keep safetyReason brief, respectful, and neutral without judging anyone. ' +
          '(2) Clothing tagging: set isClothing=true for tops, bottoms, dresses, ethnic/traditional wear, outerwear, shoes, or fashion accessories (including items worn on a hanger, laid flat, or modest outfits). ' +
          'Never comment negatively on any body, size, skin tone, or identity. Focus styling notes strictly on garment pairing, fabric, or color.',
        input: [
          {
            type: 'image',
            mime_type: safeMime,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: 'Screen this photo for safety and return accurate wardrobe tags using the required JSON schema.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GARMENT_ANALYSIS_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'AI tagging returned an empty response. Please try again.' });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to analyze image right now.';
      console.error('analyze-garment error:', message);
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        return res.status(403).json({
          error: 'Please check your Gemini API key in Settings > Secrets.',
        });
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        return res.status(429).json({
          error: 'AI tagging quota reached temporarily. Please try again shortly or enter tags manually.',
        });
      }
      return res.status(500).json({ error: 'AI tagging failed. Please try again or fill in tags manually.' });
    }
  });

  function mapWeatherCode(code: number): { condition: string; isRainy: boolean } {
    if (code === 0) return { condition: 'Clear sky', isRainy: false };
    if (code >= 1 && code <= 3) return { condition: 'Partly cloudy', isRainy: false };
    if (code === 45 || code === 48) return { condition: 'Misty', isRainy: false };
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      return { condition: 'Light rain', isRainy: true };
    }
    if (code >= 71 && code <= 77) return { condition: 'Snowy', isRainy: false };
    if (code >= 95) return { condition: 'Thunderstorms', isRainy: true };
    return { condition: 'Mild', isRainy: false };
  }

  function deriveSeasonHint(tempC: number): 'Spring' | 'Summer' | 'Autumn' | 'Winter' {
    if (tempC >= 27) return 'Summer';
    if (tempC >= 19) return 'Spring';
    if (tempC >= 11) return 'Autumn';
    return 'Winter';
  }

  app.get('/api/weather', async (req: Request, res: Response) => {
    try {
      const lat = Number(req.query.lat);
      const lon = Number(req.query.lon);
      const label =
        typeof req.query.label === 'string' && req.query.label.trim()
          ? req.query.label.trim().slice(0, 48)
          : 'Your area';

      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
      }

      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}` +
        `&longitude=${encodeURIComponent(String(lon))}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code&timezone=auto`;

      const apiRes = await fetch(url);
      if (!apiRes.ok) {
        return res.status(502).json({ error: 'Weather service unavailable right now.' });
      }
      const json = (await apiRes.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          apparent_temperature?: number;
          weather_code?: number;
        };
      };

      const tempC = Math.round(json.current?.temperature_2m ?? 22);
      const feelsLikeC = Math.round(json.current?.apparent_temperature ?? tempC);
      const humidity = Math.round(json.current?.relative_humidity_2m ?? 55);
      const { condition, isRainy } = mapWeatherCode(json.current?.weather_code ?? 1);

      return res.json({
        tempC,
        feelsLikeC,
        condition,
        isRainy,
        humidity,
        locationLabel: label,
        seasonHint: deriveSeasonHint(tempC),
      });
    } catch (err) {
      console.error('weather error:', err instanceof Error ? err.message : err);
      return res.status(502).json({ error: 'Could not reach weather service.' });
    }
  });

  async function readTrendsFile() {
    const filePath = path.resolve(__dirname, 'data', 'trends.json');
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as {
      updatedAt: string;
      source: string;
      trends: {
        id: string;
        title: string;
        season: string;
        keywords: string[];
        palettes: string[];
        summary: string;
      }[];
    };
  }

  app.get('/api/trends', async (_req: Request, res: Response) => {
    try {
      const data = await readTrendsFile();
      return res.json(data);
    } catch (err) {
      console.error('trends error:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'Could not load trend data.' });
    }
  });

  const OUTFIT_SCHEMA = {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Crisp 2-5 word magazine-style outfit title, e.g. Marigold Denim Fusion.',
      },
      garmentIds: {
        type: 'array',
        items: { type: 'string' },
        description: 'Exact garment IDs chosen strictly from the provided closet list (2 to 6 items).',
      },
      stylingNote: {
        type: 'string',
        description: 'Friendly 1-2 sentence explanation of why these pieces work together (color, texture, weather). Never comment on bodies.',
      },
      trendHighlight: {
        type: 'string',
        description: 'Short note linking the outfit to one of the supplied updatable trends, if relevant.',
      },
      colorHarmony: {
        type: 'string',
        description: 'Brief 3-6 word palette summary, e.g. Warm marigold meets cool indigo.',
      },
      missingNotice: {
        type: 'string',
        description: 'If a core category like bottoms, tops, or shoes is missing from the closet, state clearly what is missing and how you picked the closest available option. Empty string if nothing essential is missing.',
      },
    },
    required: ['title', 'garmentIds', 'stylingNote', 'trendHighlight', 'colorHarmony', 'missingNotice'],
  };

  app.post('/api/style-outfit', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Gemini API key is not configured. Please check Settings > Secrets.',
        });
      }

      const body = req.body as {
        garments?: {
          id: string;
          title: string;
          category: string;
          color: string;
          secondaryColor?: string;
          pattern?: string;
          fabric?: string;
          seasons?: string[];
          occasions?: string[];
        }[];
        occasion?: string;
        mood?: string;
        weather?: {
          tempC: number;
          condition: string;
          isRainy: boolean;
          seasonHint: string;
        };
        stylePreferences?: string[];
        feedbackSummary?: {
          likedCombos?: string[];
          dislikedCombos?: string[];
          avoidComboIds?: string[];
        };
      };

      const garments = Array.isArray(body.garments) ? body.garments.slice(0, 80) : [];
      if (garments.length === 0) {
        return res.status(400).json({ error: 'Add at least one piece to your closet first.' });
      }

      const validIds = new Set(garments.map((g) => g.id));
      const trendsData = await readTrendsFile().catch(() => ({ updatedAt: '', source: '', trends: [] }));

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are StyleSpin, an inclusive, encouraging personal stylist. ' +
          'CRITICAL RULES: ' +
          '(1) Select garmentIds ONLY from the exact IDs provided in the user closet list—never invent items. ' +
          '(2) Balance weather comfort, occasion, mood, color harmony, current updatable trends, and the user’s style preferences. ' +
          '(3) Learn from feedbackSummary: lean into liked vibes and avoid repeating disliked or avoidComboIds sets verbatim when other items exist. ' +
          '(4) If the closet lacks a core slot (e.g., no bottoms or no shoes), clearly mention that in missingNotice and offer the closest option from what they own. ' +
          '(5) Be strictly body-neutral and upbeat: discuss only colors, textures, silhouettes, layering, and weather—never comment on any body.',
        input: JSON.stringify({
          occasion: body.occasion || 'Casual',
          mood: body.mood || 'Relaxed',
          weather: body.weather || { tempC: 22, condition: 'Mild', isRainy: false, seasonHint: 'Spring' },
          stylePreferences: body.stylePreferences || ['unisex'],
          currentTrends: trendsData.trends.map((t) => ({
            title: t.title,
            season: t.season,
            keywords: t.keywords,
            palettes: t.palettes,
            summary: t.summary,
          })),
          feedbackSummary: body.feedbackSummary || {},
          closet: garments,
        }),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: OUTFIT_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Styling engine returned an empty suggestion. Please try again.' });
      }

      const parsed = JSON.parse(rawText) as {
        title: string;
        garmentIds: string[];
        stylingNote: string;
        trendHighlight: string;
        colorHarmony: string;
        missingNotice: string;
      };

      const filteredIds = Array.from(
        new Set((parsed.garmentIds || []).filter((id) => validIds.has(id)))
      );

      if (filteredIds.length === 0) {
        return res.json({
          title: parsed.title || 'Closet Edit',
          garmentIds: garments.slice(0, Math.min(3, garments.length)).map((g) => g.id),
          stylingNote: parsed.stylingNote || 'A balanced combination drawn straight from your closet.',
          trendHighlight: parsed.trendHighlight || '',
          colorHarmony: parsed.colorHarmony || 'Balanced tones',
          missingNotice:
            parsed.missingNotice ||
            'Add a few more categories like bottoms or outerwear for richer outfit combinations.',
        });
      }

      return res.json({
        title: parsed.title || 'Today’s Look',
        garmentIds: filteredIds,
        stylingNote: parsed.stylingNote || '',
        trendHighlight: parsed.trendHighlight || '',
        colorHarmony: parsed.colorHarmony || '',
        missingNotice: parsed.missingNotice || '',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to style an outfit right now.';
      console.error('style-outfit error:', message);
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        return res.status(403).json({
          error: 'Please check your Gemini API key in Settings > Secrets.',
        });
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        return res.status(429).json({
          error: 'AI styling quota reached temporarily. Please try again shortly.',
        });
      }
      return res.status(500).json({ error: 'Could not generate an outfit right now. Please try again.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StyleSpin server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StyleSpin server:', err);
  process.exit(1);
});
