import Fastify from 'fastify';
import cors from '@fastify/cors';
import { loadConfig } from './env.js';

export async function buildServer() {
  const config = loadConfig();
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'test' ? 'silent' : 'info',
    },
  });

  await app.register(cors, {
    origin: [config.frontendOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  });

  app.get('/api/health', async () => {
    return {
      backend: 'ok',
      hindsight: {
        provider: 'HindsightProvider',
        reachable: false,
        base_url: config.hindsightBaseUrl,
        bank_id: config.hindsightBankId,
        error: 'Hindsight routes pending Phase 4 integration',
      },
      groq: {
        configured: Boolean(config.groqApiKey),
        model: config.groqModel,
      },
      band: {
        configured: Boolean(config.bandApiKey && config.bandRoomId),
      },
    };
  });

  return app;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
  const config = loadConfig();
  const app = await buildServer();
  try {
    await app.listen({ port: config.port, host: config.host });
    console.log(`STORM MEMORY API listening on http://${config.host}:${config.port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}
