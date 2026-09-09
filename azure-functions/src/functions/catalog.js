import { app } from '@azure/functions';
import { getBearer, json, readJson, verifyUserJwt } from '../lib/http.js';
import { publicCatalog } from '../lib/sharedAi.js';

app.http('aiCatalog', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'ai/catalog',
  handler: async (request) => {
    try {
      const token = getBearer(request);
      if (!token) return json(401, { error: 'Unauthorized' });
      await verifyUserJwt(token);
      return json(200, publicCatalog());
    } catch (e) {
      return json(e.status || 500, { error: e.message || 'Catalog failed' });
    }
  },
});
