const VIDEO_MODELS = {
  kling25: {
    t2v: 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video',
    i2v: 'fal-ai/kling-video/v2.5-turbo/pro/image-to-video',
    imageField: 'image_url',
  },
  kling3: {
    t2v: 'fal-ai/kling-video/v3/pro/text-to-video',
    i2v: 'fal-ai/kling-video/v3/pro/image-to-video',
    imageField: 'start_image_url',
  },
};

const JOBS = {
  image_t2i: {
    jobKind: 'image_t2i',
    modality: 'image',
    credits: 2,
    mime: 'image/jpeg',
    ext: 'jpg',
    label: 'AI image',
    falModel: 'fal-ai/flux-pro/kontext/text-to-image',
  },
  image_i2i: {
    jobKind: 'image_i2i',
    modality: 'image',
    credits: 3,
    mime: 'image/jpeg',
    ext: 'jpg',
    label: 'AI image edit',
    falModel: 'fal-ai/flux-pro/kontext',
  },
  video_t2v: {
    jobKind: 'video_t2v',
    modality: 'video',
    credits: 15,
    mime: 'video/mp4',
    ext: 'mp4',
    label: 'AI video',
    falModel: 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video',
  },
  video_i2v: {
    jobKind: 'video_i2v',
    modality: 'video',
    credits: 15,
    mime: 'video/mp4',
    ext: 'mp4',
    label: 'AI video from photo',
    falModel: 'fal-ai/kling-video/v2.5-turbo/pro/image-to-video',
  },
};

export function videoModelKey() {
  const raw = String(process.env.AI_VIDEO_MODEL || 'kling25').toLowerCase();
  return raw === 'kling3' ? 'kling3' : 'kling25';
}

export function getJobSpec(jobKind) {
  const spec = JOBS[jobKind];
  if (!spec) return null;
  if (spec.modality === 'video') {
    const video = VIDEO_MODELS[videoModelKey()];
    const falModel = jobKind === 'video_i2v' ? video.i2v : video.t2v;
    return { ...spec, falModel, imageField: video.imageField };
  }
  return { ...spec, imageField: 'image_url' };
}

const IMAGE_ASPECTS = ['21:9', '16:9', '4:3', '3:2', '1:1', '2:3', '3:4', '9:16', '9:21'];
const VIDEO_ASPECTS = ['16:9', '9:16', '1:1'];
const DEFAULT_NEGATIVE =
  'blur, distort, and low quality, picture frame, gold border, wall, gallery, letterboxing, pillarboxing, black bars, matte, empty margins, TV bezel, monitor screen';

export function parseGenOptions(raw, modality) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const allowed = modality === 'video' ? VIDEO_ASPECTS : IMAGE_ASPECTS;
  const aspect = allowed.includes(src.aspectRatio) ? src.aspectRatio : modality === 'video' ? '16:9' : '16:9';
  const duration = modality === 'video' && String(src.duration) === '10' ? '10' : '5';
  const guidance = Number(src.guidanceScale);
  const cfg = Number(src.cfgScale);
  return {
    aspectRatio: aspect,
    duration,
    mood: src.mood === 'mysterious' || src.mood === 'cheerful' || src.mood === 'academic' ? src.mood : 'classic',
    motion: src.motion === 'active' ? 'active' : 'subtle',
    style:
      src.style === 'photoreal' ||
      src.style === 'fantasy' ||
      src.style === 'enchanted' ||
      src.style === 'illustration' ||
      src.style === 'anime' ||
      src.style === 'vintage'
        ? src.style
        : 'cinematic',
    negativePrompt:
      typeof src.negativePrompt === 'string' && src.negativePrompt.trim()
        ? src.negativePrompt.trim().slice(0, 400)
        : DEFAULT_NEGATIVE,
    cfgScale: Number.isFinite(cfg) ? Math.min(1, Math.max(0, cfg)) : 0.5,
    guidanceScale: Number.isFinite(guidance) ? Math.min(20, Math.max(1, guidance)) : 3.5,
    enhancePrompt: src.enhancePrompt !== false,
  };
}

export function creditsForJob(jobKind, options) {
  const spec = getJobSpec(jobKind);
  if (!spec) return 0;
  if (spec.modality === 'video') {
    return options?.duration === '10' ? 25 : 15;
  }
  return spec.credits;
}

export function publicCatalog() {
  const video = VIDEO_MODELS[videoModelKey()];
  return {
    jobs: Object.values(JOBS).map((spec) => {
      const full = getJobSpec(spec.jobKind);
      return {
        jobKind: spec.jobKind,
        modality: spec.modality,
        credits: spec.credits,
        mime: spec.mime,
        label: spec.label,
        modelId: full.falModel,
      };
    }),
    videoModel: videoModelKey(),
    videoEndpoints: { t2v: video.t2v, i2v: video.i2v },
    settings: {
      imageAspectRatios: [
        { value: '21:9', label: 'Ultra-wide' },
        { value: '16:9', label: 'Landscape' },
        { value: '4:3', label: 'Classic' },
        { value: '3:2', label: 'Photo' },
        { value: '1:1', label: 'Square' },
        { value: '2:3', label: 'Tall photo' },
        { value: '3:4', label: 'Portrait 3:4' },
        { value: '9:16', label: 'Portrait' },
        { value: '9:21', label: 'Ultra-tall' },
      ],
      videoAspectRatios: [
        { value: '16:9', label: 'Landscape' },
        { value: '1:1', label: 'Square' },
        { value: '9:16', label: 'Portrait' },
      ],
      aspectRatios: [
        { value: '16:9', label: 'Landscape' },
        { value: '9:16', label: 'Portrait' },
      ],
      durations: [
        { value: '5', credits: 15 },
        { value: '10', credits: 25 },
      ],
      styles: [
        { value: 'cinematic', label: 'Cinematic' },
        { value: 'photoreal', label: 'Photoreal' },
        { value: 'fantasy', label: 'Fantasy' },
        { value: 'enchanted', label: 'Enchanted portrait' },
        { value: 'illustration', label: 'Illustration' },
        { value: 'anime', label: 'Anime' },
        { value: 'vintage', label: 'Vintage' },
      ],
      moods: [
        { value: 'classic', label: 'Classic' },
        { value: 'mysterious', label: 'Mysterious' },
        { value: 'cheerful', label: 'Cheerful' },
        { value: 'academic', label: 'Academic' },
      ],
      motions: [
        { value: 'subtle', label: 'Subtle' },
        { value: 'active', label: 'Active' },
      ],
      promptMatch: [
        { value: 'loose', label: 'Loose' },
        { value: 'balanced', label: 'Balanced' },
        { value: 'strict', label: 'Strict' },
      ],
      imageEnhancePrompt: true,
    },
  };
}

/**
 * @param {{ kind?: string, jobKind?: string, sourceMediaId?: string|null }} input
 */
export function resolveJobKind({ kind, jobKind, sourceMediaId }) {
  if (jobKind && JOBS[jobKind]) {
    const needsSource = jobKind === 'image_i2i' || jobKind === 'video_i2v';
    const forbidsSource = jobKind === 'image_t2i' || jobKind === 'video_t2v';
    if (needsSource && !sourceMediaId) {
      throw Object.assign(new Error(`${jobKind} requires a source image`), { status: 400 });
    }
    if (forbidsSource && sourceMediaId) {
      // Source present: upgrade to the i2i / i2v variant of the same modality
      return jobKind.startsWith('image') ? 'image_i2i' : 'video_i2v';
    }
    return jobKind;
  }

  const modality = String(kind || '').toLowerCase();
  if (modality !== 'image' && modality !== 'video') {
    throw Object.assign(new Error('kind must be image or video'), { status: 400 });
  }
  if (modality === 'image') return sourceMediaId ? 'image_i2i' : 'image_t2i';
  return sourceMediaId ? 'video_i2v' : 'video_t2v';
}
