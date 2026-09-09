import { ensureFrameConstraints } from './suggestPrompt.js';

/**
 * Build fal.ai input for a job without downloading results.
 */
export async function buildFalInput({ fal, spec, jobKind, prompt, sourceUrl, sourceBuffer, sourceMime, options = {} }) {
  const aspect = options.aspectRatio || '16:9';
  const framed = ensureFrameConstraints(prompt, {
    kind: spec.modality,
    aspectRatio: aspect,
    mood: options.mood,
    motion: options.motion,
    style: options.style,
  });
  const input = { prompt: framed };

  if (spec.modality === 'image') {
    input.output_format = 'jpeg';
    input.num_images = 1;
    input.aspect_ratio = aspect;
    input.guidance_scale = typeof options.guidanceScale === 'number' ? options.guidanceScale : 3.5;
    input.enhance_prompt = options.enhancePrompt !== false;
  }

  if (spec.modality === 'video') {
    input.duration = String(options.duration) === '10' ? '10' : '5';
    input.aspect_ratio = aspect;
    input.negative_prompt =
      options.negativePrompt ||
      'blur, distort, and low quality, letterboxing, black bars, picture frame, gold border';
    input.cfg_scale = typeof options.cfgScale === 'number' ? options.cfgScale : 0.5;
  }

  if (jobKind === 'image_i2i' || jobKind === 'video_i2v') {
    let uploaded = sourceUrl || null;
    if (!uploaded && sourceBuffer) {
      const ext = (sourceMime || '').includes('png') ? 'png' : 'jpg';
      const file = new File([new Uint8Array(sourceBuffer)], `source.${ext}`, {
        type: sourceMime || 'image/jpeg',
      });
      uploaded = await fal.storage.upload(file);
    }
    if (!uploaded) throw Object.assign(new Error('Source image required'), { status: 400 });
    input.image_url = uploaded;
    if (spec.imageField && spec.imageField !== 'image_url') {
      input[spec.imageField] = uploaded;
    }
  }

  return input;
}

export function extractMediaUrl(data) {
  if (!data) return null;
  if (data.video?.url) return data.video.url;
  if (data.image?.url) return data.image.url;
  if (Array.isArray(data.images) && data.images[0]?.url) return data.images[0].url;
  if (typeof data.url === 'string') return data.url;
  return null;
}

export function extractThumbnailUrl(data, resultUrl, mediaType) {
  if (!data) return mediaType === 'image' ? resultUrl : null;
  if (data.thumbnail?.url) return data.thumbnail.url;
  if (typeof data.thumbnail_url === 'string') return data.thumbnail_url;
  if (data.video?.thumbnail_url) return data.video.thumbnail_url;
  if (data.image?.url) return data.image.url;
  if (Array.isArray(data.images) && data.images[0]?.url) return data.images[0].url;
  if (mediaType === 'image') return resultUrl;
  return null;
}

export function mediaTypeForSpec(spec) {
  return spec?.modality === 'video' ? 'video' : 'image';
}

export async function getFalClient() {
  const key = process.env.FAL_KEY;
  if (!key) throw Object.assign(new Error('FAL_KEY not set'), { status: 500 });
  const { fal } = await import('@fal-ai/client');
  fal.config({ credentials: key });
  return fal;
}
