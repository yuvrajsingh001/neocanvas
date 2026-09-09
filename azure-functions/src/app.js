import { app } from '@azure/functions';
import './functions/catalog.js';
import './functions/generate.js';
import './functions/jobStatus.js';

// Side-effect imports register HTTP routes on `app`.
export { app };
