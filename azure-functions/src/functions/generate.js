import { app } from '@azure/functions';
import { v4 as uuid } from 'uuid';
import { getBearer, json, readJson, verifyUserJwt } from '../lib/http.js';
import {
  chargeCredits,
  refundCredits,
  upsertJob,
  upsertLibraryItem,
} from '../lib/creditsClient.js';
import {
  creditsForJob,
  generateCdnResult,
  getJobSpec,
  mockCdnResult,
  parseGenOptions,
  resolveJobKind,
  submitCdnJob,
} from '../lib/sharedAi.js';

function providerName() {
  return String(process.env.AI_PROVIDER || 'fal').toLowerCase();
}

function shouldAsync(jobKind, body) {
  if (body?.async === true) return true;
  if (body?.async === false) return false;
  const spec = getJobSpec(jobKind);
  if (spec?.modality === 'video') {
    return String(process.env.AI_ASYNC_VIDEO || '1') !== '0';
  }
  return String(process.env.AI_SYNC_IMAGE || '1') === '0';
}

/**
 * POST /api/ai/generate
 *
 * Body:
 * {
 *   prompt: string,
 *   kind?: 'image'|'video',
 *   jobKind?: string,
 *   options?: object,
 *   sourceImageUrl?: string,   // https or fal storage URL
 *   sourceMediaId?: string,    // optional dogfood id (not loaded here)
 *   async?: boolean
 * }
 *
 * Sync response:
 * { jobId, status:'completed', resultUrl, thumbnailUrl, mediaType, creditsCharged, balance }
 *
 * Async response:
 * { jobId, status:'queued', mediaType, creditsCharged, balance }
 */
app.http('aiGenerate', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'ai/generate',
  handler: async (request, context) => {
    let charged = 0;
    let jobId = null;
    let userId = null;

    try {
      const token = getBearer(request);
      if (!token) return json(401, { error: 'Unauthorized' });
      const authUser = await verifyUserJwt(token);
      userId = authUser.id;

      const body = await readJson(request);
      const prompt = String(body.prompt || '').trim();
      if (prompt.length < 3) return json(400, { error: 'prompt required' });

      const sourceImageUrl = body.sourceImageUrl || body.sourceUrl || null;
      const sourceMediaId = body.sourceMediaId || null;
      let sourceBuffer = null;
      let sourceMime = body.sourceMime || 'image/jpeg';
      if (typeof body.sourceImageBase64 === 'string' && body.sourceImageBase64.length > 32) {
        const raw = body.sourceImageBase64.replace(/^data:[^;]+;base64,/, '');
        sourceBuffer = Buffer.from(raw, 'base64');
      }

      let resolvedKind;
      try {
        resolvedKind = resolveJobKind({
          kind: body.kind,
          jobKind: body.jobKind,
          sourceMediaId: sourceImageUrl || sourceBuffer || sourceMediaId || null,
        });
      } catch (e) {
        return json(e.status || 400, { error: e.message });
      }

      const needsSource = resolvedKind === 'image_i2i' || resolvedKind === 'video_i2v';
      if (needsSource && !sourceImageUrl && !sourceBuffer) {
        return json(400, {
          error: 'sourceImageUrl or sourceImageBase64 required for image edit / image-to-video',
        });
      }

      const spec = getJobSpec(resolvedKind);
      const genOptions = parseGenOptions(body.options, spec.modality);
      const credits = creditsForJob(resolvedKind, genOptions);
      jobId = uuid();

      if (providerName() === 'fal' && !process.env.FAL_KEY) {
        return json(500, { error: 'AI_PROVIDER=fal but FAL_KEY is not set' });
      }

      let charge;
      try {
        charge = await chargeCredits({
          userId,
          credits,
          jobId,
          kind: resolvedKind,
        });
      } catch (e) {
        return json(e.status || 502, {
          error: e.message,
          ...(e.data || {}),
        });
      }
      charged = credits;

      await upsertJob({
        id: jobId,
        userId,
        prompt,
        kind: resolvedKind,
        status: 'running',
        provider: providerName(),
        creditsCharged: credits,
        modelId: spec.falModel,
        options: genOptions,
        sourceMediaId,
        mediaType: spec.modality === 'video' ? 'video' : 'image',
      });

      const asyncMode = shouldAsync(resolvedKind, body);

      if (providerName() === 'mock') {
        const mock = mockCdnResult({ jobId, jobKind: resolvedKind });
        await upsertJob({
          id: jobId,
          userId,
          prompt,
          status: 'completed',
          provider: 'mock',
          providerJobId: mock.providerJobId,
          resultUrl: mock.resultUrl,
          thumbnailUrl: mock.thumbnailUrl,
          mediaType: mock.mediaType,
          creditsCharged: credits,
          kind: resolvedKind,
          modelId: mock.modelId,
          options: genOptions,
        });
        try {
          await upsertLibraryItem({
            userId,
            kind: 'ai',
            mime: mock.mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
            url: mock.resultUrl,
            thumbnailUrl: mock.thumbnailUrl,
            prompt,
            title: prompt.slice(0, 80),
            sourceJobId: jobId,
          });
        } catch (libErr) {
          context.error('library upsert failed', libErr);
        }
        return json(200, {
          jobId,
          status: 'completed',
          resultUrl: mock.resultUrl,
          thumbnailUrl: mock.thumbnailUrl,
          mediaType: mock.mediaType,
          creditsCharged: credits,
          balance: charge.balance,
        });
      }

      if (asyncMode) {
        const submitted = await submitCdnJob({
          prompt,
          jobId,
          jobKind: resolvedKind,
          sourceUrl: sourceImageUrl,
          sourceBuffer,
          sourceMime,
          options: genOptions,
        });
        await upsertJob({
          id: jobId,
          userId,
          prompt,
          status: 'queued',
          provider: 'fal',
          providerJobId: submitted.providerJobId,
          mediaType: submitted.mediaType,
          creditsCharged: credits,
          kind: resolvedKind,
          modelId: submitted.modelId,
          options: genOptions,
        });
        return json(202, {
          jobId,
          status: 'queued',
          mediaType: submitted.mediaType,
          creditsCharged: credits,
          balance: charge.balance,
        });
      }

      const cdn = await generateCdnResult({
        prompt,
        jobId,
        jobKind: resolvedKind,
        sourceUrl: sourceImageUrl,
        sourceBuffer,
        sourceMime,
        options: genOptions,
      });

      await upsertJob({
        id: jobId,
        userId,
        prompt,
        status: 'completed',
        provider: 'fal',
        providerJobId: cdn.providerJobId,
        resultUrl: cdn.resultUrl,
        thumbnailUrl: cdn.thumbnailUrl,
        mediaType: cdn.mediaType,
        creditsCharged: credits,
        kind: resolvedKind,
        modelId: cdn.modelId,
        options: genOptions,
      });

      try {
        await upsertLibraryItem({
          userId,
          kind: 'ai',
          mime: cdn.mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
          url: cdn.resultUrl,
          thumbnailUrl: cdn.thumbnailUrl,
          prompt,
          title: prompt.slice(0, 80),
          sourceJobId: jobId,
        });
      } catch (libErr) {
        context.error('library upsert failed', libErr);
      }

      return json(200, {
        jobId,
        status: 'completed',
        resultUrl: cdn.resultUrl,
        thumbnailUrl: cdn.thumbnailUrl,
        mediaType: cdn.mediaType,
        creditsCharged: credits,
        balance: charge.balance,
      });
    } catch (e) {
      context.error('aiGenerate failed', e);
      if (charged > 0 && userId && jobId) {
        try {
          await refundCredits({ userId, credits: charged, jobId });
          await upsertJob({
            id: jobId,
            userId,
            prompt: '(failed)',
            status: 'failed',
            error: e.message || 'Generation failed',
            creditsCharged: charged,
          });
        } catch (refundErr) {
          context.error('refund failed', refundErr);
        }
      }
      return json(e.status || 500, { error: e.message || 'Generation failed', jobId });
    }
  },
});
