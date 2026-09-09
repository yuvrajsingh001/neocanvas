import { app } from '@azure/functions';
import { getBearer, json, verifyUserJwt } from '../lib/http.js';
import { getJob, refundCredits, upsertJob, upsertLibraryItem } from '../lib/creditsClient.js';
import { getQueuedCdnResult } from '../lib/sharedAi.js';

/**
 * GET /api/ai/jobs/{id}
 * Poll async CDN generation. When fal completes, persists resultUrl/thumbnailUrl.
 */
app.http('aiJobStatus', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'ai/jobs/{id}',
  handler: async (request, context) => {
    try {
      const token = getBearer(request);
      if (!token) return json(401, { error: 'Unauthorized' });
      const authUser = await verifyUserJwt(token);

      const id = request.params.id;
      if (!id) return json(400, { error: 'job id required' });

      const { job } = await getJob(id, authUser.id);
      if (!job || job.userId !== authUser.id) {
        return json(404, { error: 'Not found' });
      }

      if (job.status === 'completed' && job.resultUrl) {
        return json(200, {
          jobId: job.id,
          status: 'completed',
          resultUrl: job.resultUrl,
          thumbnailUrl: job.thumbnailUrl,
          mediaType: job.mediaType,
          creditsCharged: job.creditsCharged,
          error: null,
        });
      }

      if (job.status === 'failed') {
        return json(200, {
          jobId: job.id,
          status: 'failed',
          error: job.error || 'failed',
          creditsCharged: job.creditsCharged,
        });
      }

      if (!job.providerJobId || !job.modelId) {
        return json(200, {
          jobId: job.id,
          status: job.status || 'queued',
          mediaType: job.mediaType,
          creditsCharged: job.creditsCharged,
        });
      }

      if (String(process.env.AI_PROVIDER || 'fal').toLowerCase() === 'mock') {
        return json(200, {
          jobId: job.id,
          status: job.status,
          mediaType: job.mediaType,
          creditsCharged: job.creditsCharged,
        });
      }

      const polled = await getQueuedCdnResult({
        modelId: job.modelId,
        providerJobId: job.providerJobId,
        jobKind: job.kind,
      });

      if (polled.status === 'queued' || polled.status === 'running') {
        if (polled.status !== job.status) {
          await upsertJob({
            id: job.id,
            userId: authUser.id,
            prompt: job.prompt,
            status: polled.status,
          });
        }
        return json(200, {
          jobId: job.id,
          status: polled.status,
          mediaType: job.mediaType,
          creditsCharged: job.creditsCharged,
        });
      }

      if (polled.status === 'failed') {
        try {
          await refundCredits({
            userId: authUser.id,
            credits: job.creditsCharged,
            jobId: job.id,
          });
        } catch (e) {
          context.error('refund on fal fail', e);
        }
        await upsertJob({
          id: job.id,
          userId: authUser.id,
          prompt: job.prompt,
          status: 'failed',
          error: polled.error || 'fal failed',
        });
        return json(200, {
          jobId: job.id,
          status: 'failed',
          error: polled.error || 'fal failed',
          creditsCharged: job.creditsCharged,
        });
      }

      await upsertJob({
        id: job.id,
        userId: authUser.id,
        prompt: job.prompt,
        status: 'completed',
        resultUrl: polled.resultUrl,
        thumbnailUrl: polled.thumbnailUrl,
        mediaType: polled.mediaType,
        providerJobId: polled.providerJobId,
        modelId: polled.modelId,
      });

      try {
        await upsertLibraryItem({
          userId: authUser.id,
          kind: 'ai',
          mime: polled.mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
          url: polled.resultUrl,
          thumbnailUrl: polled.thumbnailUrl,
          prompt: job.prompt,
          title: String(job.prompt || '').slice(0, 80),
          sourceJobId: job.id,
        });
      } catch (libErr) {
        context.error('library upsert failed', libErr);
      }

      return json(200, {
        jobId: job.id,
        status: 'completed',
        resultUrl: polled.resultUrl,
        thumbnailUrl: polled.thumbnailUrl,
        mediaType: polled.mediaType,
        creditsCharged: job.creditsCharged,
        error: null,
      });
    } catch (e) {
      context.error('aiJobStatus failed', e);
      return json(e.status || 500, { error: e.message || 'Status failed' });
    }
  },
});
