import sharp from 'sharp';
import { getJobSpec } from './catalog.js';
import { buildFalInput, extractMediaUrl } from './falHelpers.js';

/**
 * Swap providers without changing routes. Set AI_PROVIDER=mock|fal
 */
export function createProvider(name) {
  switch ((name || 'mock').toLowerCase()) {
    case 'fal':
      return falProvider();
    case 'mock':
    default:
      return mockProvider();
  }
}

export function activeProviderName() {
  return String(process.env.AI_PROVIDER || 'mock').toLowerCase();
}

function mockProvider() {
  return {
    async generate({ prompt, jobId, jobKind }) {
      await new Promise((r) => setTimeout(r, 800));
      const spec = getJobSpec(jobKind);
      if (!spec) throw new Error(`Unknown job kind ${jobKind}`);

      if (spec.modality === 'image') {
        const svg = `<svg width="1280" height="800" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="#1a1612"/>
          <text x="64" y="120" fill="#e8dcc8" font-size="36" font-family="sans-serif">Mock AI image</text>
          <text x="64" y="180" fill="#a89880" font-size="22" font-family="sans-serif">${escapeXml(prompt.slice(0, 80))}</text>
        </svg>`;
        const buffer = await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();
        return { buffer, mime: spec.mime, providerJobId: `mock_${jobId}` };
      }

      return {
        buffer: Buffer.from(`MOCK_AI_VIDEO ${jobId} ${prompt.slice(0, 80)}`),
        mime: spec.mime,
        providerJobId: `mock_${jobId}`,
      };
    },
  };
}

export const TRANSCRIPTION_MODEL = process.env.TRANSCRIPTION_MODEL || 'mistralai/voxtral-small-24b-2507-stt';

export async function transcribeAudio({ buffer, mime, filename }) {
  // If OPENROUTER_API_KEY is configured, use OpenRouter transcription
  const openRouterKey = process.env.OPENROUTER_API_KEY;
  if (openRouterKey) {
    try {
      const base64Audio = Buffer.isBuffer(buffer) ? buffer.toString('base64') : Buffer.from(buffer).toString('base64');
      const format = (filename || '').endsWith('.wav') || (mime || '').includes('wav') ? 'wav' : 'm4a';

      const response = await fetch('https://openrouter.ai/api/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://neocanvas.art',
          'X-OpenRouter-Title': 'NeoCanvas',
        },
        body: JSON.stringify({
          model: TRANSCRIPTION_MODEL,
          input_audio: {
            data: base64Audio,
            format,
          },
        }),
      });

      const data = await response.json();
      if (data?.text) {
        return { text: data.text.trim(), provider: 'openrouter' };
      }
      if (data?.error) {
        console.warn('[transcribe] OpenRouter error:', data.error);
      }
    } catch (e) {
      console.warn('[transcribe] OpenRouter error, falling back:', e.message);
    }
  }

  const provider = String(process.env.AI_PROVIDER || 'mock').toLowerCase();
  if (provider !== 'fal' || !process.env.FAL_KEY) {
    return {
      text: 'a person standing in a candlelit hall, looking toward the camera',
      provider: 'mock',
    };
  }

  const key = process.env.FAL_KEY;
  const { fal } = await import('@fal-ai/client');
  fal.config({ credentials: key });

  const type = mime || 'audio/m4a';
  const name = filename || 'prompt.m4a';
  const file = new File([new Uint8Array(buffer)], name, { type });
  const audio_url = await fal.storage.upload(file);
  const result = await fal.subscribe('fal-ai/whisper', {
    input: { audio_url, task: 'transcribe' },
    logs: false,
  });
  const text = extractTranscript(result?.data);
  return { text, provider: 'fal' };
}

function extractTranscript(data) {
  if (!data) return '';
  if (typeof data.text === 'string') return data.text.trim();
  if (typeof data.transcription === 'string') return data.transcription.trim();
  if (Array.isArray(data.chunks) && data.chunks[0]?.text) {
    return data.chunks.map((c) => c.text).filter(Boolean).join(' ').trim();
  }
  return '';
}

function falProvider() {
  return {
    async generate({ prompt, jobId, jobKind, sourceBuffer, sourceMime, options }) {
      const key = process.env.FAL_KEY;
      if (!key) throw new Error('FAL_KEY not set');

      const spec = getJobSpec(jobKind);
      if (!spec?.falModel) throw new Error(`Unknown job kind ${jobKind}`);

      const { fal } = await import('@fal-ai/client');
      fal.config({ credentials: key });

      const input = await buildFalInput({ fal, spec, jobKind, prompt, sourceBuffer, sourceMime, options });
      console.log(`[ai] fal ${jobKind} job=${jobId} → ${spec.falModel} ${JSON.stringify({
        duration: input.duration,
        aspect_ratio: input.aspect_ratio,
      })}`);

      const result = await fal.subscribe(spec.falModel, { input, logs: false });
      const url = extractMediaUrl(result?.data);
      if (!url) {
        throw new Error(`fal response missing media URL: ${JSON.stringify(result?.data || {}).slice(0, 400)}`);
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to download fal result (${res.status})`);
      const buffer = Buffer.from(await res.arrayBuffer());
      return { buffer, mime: spec.mime, providerJobId: result.requestId || `fal_${jobId}` };
    },
  };
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
