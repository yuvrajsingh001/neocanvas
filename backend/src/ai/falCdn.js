import { getJobSpec } from './catalog.js';
import {
  buildFalInput,
  extractMediaUrl,
  extractThumbnailUrl,
  getFalClient,
  mediaTypeForSpec,
} from './falHelpers.js';

/**
 * Run fal.subscribe and return CDN URLs only (no local file write).
 * Happy path for Azure Function / serverless AI.
 */
export async function generateCdnResult({
  prompt,
  jobId,
  jobKind,
  sourceUrl,
  sourceBuffer,
  sourceMime,
  options,
}) {
  const spec = getJobSpec(jobKind);
  if (!spec?.falModel) throw Object.assign(new Error(`Unknown job kind ${jobKind}`), { status: 400 });

  const fal = await getFalClient();
  const input = await buildFalInput({
    fal,
    spec,
    jobKind,
    prompt,
    sourceUrl,
    sourceBuffer,
    sourceMime,
    options,
  });

  console.log(`[ai-cdn] fal ${jobKind} job=${jobId} → ${spec.falModel}`);
  const result = await fal.subscribe(spec.falModel, { input, logs: false });
  const resultUrl = extractMediaUrl(result?.data);
  if (!resultUrl) {
    throw new Error(`fal response missing media URL: ${JSON.stringify(result?.data || {}).slice(0, 400)}`);
  }

  const mediaType = mediaTypeForSpec(spec);
  return {
    resultUrl,
    thumbnailUrl: extractThumbnailUrl(result?.data, resultUrl, mediaType),
    mediaType,
    mime: spec.mime,
    providerJobId: result.requestId || `fal_${jobId}`,
    modelId: spec.falModel,
  };
}

/**
 * Queue async fal job (video). Caller polls with getQueuedCdnResult.
 */
export async function submitCdnJob({
  prompt,
  jobId,
  jobKind,
  sourceUrl,
  sourceBuffer,
  sourceMime,
  options,
}) {
  const spec = getJobSpec(jobKind);
  if (!spec?.falModel) throw Object.assign(new Error(`Unknown job kind ${jobKind}`), { status: 400 });

  const fal = await getFalClient();
  const input = await buildFalInput({
    fal,
    spec,
    jobKind,
    prompt,
    sourceUrl,
    sourceBuffer,
    sourceMime,
    options,
  });

  console.log(`[ai-cdn] fal.queue.submit ${jobKind} job=${jobId} → ${spec.falModel}`);
  const submitted = await fal.queue.submit(spec.falModel, { input });
  return {
    providerJobId: submitted.request_id || submitted.requestId,
    modelId: spec.falModel,
    mediaType: mediaTypeForSpec(spec),
    mime: spec.mime,
  };
}

/**
 * Poll fal queue for a previously submitted request.
 */
export async function getQueuedCdnResult({ modelId, providerJobId, jobKind }) {
  const fal = await getFalClient();
  const statusPayload = await fal.queue.status(modelId, {
    requestId: providerJobId,
    logs: false,
  });

  const raw = String(statusPayload?.status || '').toUpperCase();
  if (raw === 'IN_QUEUE' || raw === 'QUEUED') {
    return { status: 'queued' };
  }
  if (raw === 'IN_PROGRESS' || raw === 'RUNNING') {
    return { status: 'running' };
  }
  if (raw === 'FAILED' || raw === 'CANCELLED' || raw === 'ERROR') {
    return {
      status: 'failed',
      error: statusPayload?.error || statusPayload?.message || 'fal job failed',
    };
  }

  const result = await fal.queue.result(modelId, { requestId: providerJobId });
  const resultUrl = extractMediaUrl(result?.data);
  if (!resultUrl) {
    return {
      status: 'failed',
      error: `fal result missing media URL: ${JSON.stringify(result?.data || {}).slice(0, 400)}`,
    };
  }

  const spec = getJobSpec(jobKind);
  const mediaType = mediaTypeForSpec(spec || { modality: 'image' });
  return {
    status: 'completed',
    resultUrl,
    thumbnailUrl: extractThumbnailUrl(result?.data, resultUrl, mediaType),
    mediaType,
    mime: spec?.mime || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
    providerJobId,
    modelId,
  };
}
