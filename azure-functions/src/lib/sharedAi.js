/**
 * Shared catalog + fal CDN helpers for Azure Functions.
 * Vendored under ./ai so the deploy zip is self-contained (no ../backend path).
 */
import {
  creditsForJob,
  getJobSpec,
  parseGenOptions,
  publicCatalog,
  resolveJobKind,
} from './ai/catalog.js';
import { generateCdnResult, submitCdnJob, getQueuedCdnResult } from './ai/falCdn.js';

export {
  creditsForJob,
  getJobSpec,
  parseGenOptions,
  publicCatalog,
  resolveJobKind,
  generateCdnResult,
  submitCdnJob,
  getQueuedCdnResult,
};

/** Mock CDN result when AI_PROVIDER=mock (no FAL_KEY spend). */
export function mockCdnResult({ jobId, jobKind }) {
  const spec = getJobSpec(jobKind);
  const mediaType = spec?.modality === 'video' ? 'video' : 'image';
  const resultUrl =
    mediaType === 'video'
      ? `https://fal.media/files/mock/${jobId}.mp4`
      : `https://fal.media/files/mock/${jobId}.jpg`;
  return {
    resultUrl,
    thumbnailUrl: resultUrl,
    mediaType,
    provider: 'mock',
    jobId,
  };
}
