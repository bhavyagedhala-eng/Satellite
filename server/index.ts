import Fastify from 'fastify';
import cors from '@fastify/cors';
import { z } from 'zod';
import { PostureActionSchema } from '../shared/types.js';
import { loadConfig } from './env.js';
import { HindsightProvider } from './memory/hindsight-provider.js';
import type { MemoryProvider } from './memory/types.js';
import { adviseOnStorm } from './agent/advisor.js';
import { computeLearningCurve, ScenarioSessionManager } from './scenario/engine.js';
import { relayStormAlertToBand } from './integrations/band-bridge.js';

const AdviseRequestSchema = z.object({
  storm_id: z.string().min(1),
  mode: z.enum(['memoryless', 'storm-memory', 'both']).default('both'),
});

const OutcomeRequestSchema = z.object({
  storm_id: z.string().min(1),
  spacecraft_id: z.string().min(1),
  recommended_action: PostureActionSchema,
  operator_decision: PostureActionSchema,
  operator_reasoning: z.string().default(''),
});

const ResetRequestSchema = z.object({
  replay_all: z.boolean().default(true),
});

export interface ServerDeps {
  memoryProvider?: MemoryProvider;
}

export async function buildServer(deps?: ServerDeps) {
  const config = loadConfig();
  const memoryProvider: MemoryProvider =
    deps?.memoryProvider ??
    new HindsightProvider({
      baseUrl: config.hindsightBaseUrl,
      apiKey: config.hindsightApiKey || undefined,
    });

  const session = new ScenarioSessionManager();
  const groqConfig = {
    apiKey: config.groqApiKey,
    model: config.groqModel,
  };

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
    const hsHealth = await memoryProvider.healthCheck();
    return {
      backend: 'ok',
      hindsight: {
        provider: memoryProvider.providerName,
        reachable: hsHealth.reachable,
        base_url: config.hindsightBaseUrl,
        bank_id: config.hindsightBankId,
        error: hsHealth.error,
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

  app.get('/api/scenario', async () => {
    return session.scenario;
  });

  app.get('/api/state', async () => {
    const hsHealth = await memoryProvider.healthCheck();
    let memories = [] as Awaited<ReturnType<MemoryProvider['listBankMemories']>>;
    if (hsHealth.reachable) {
      try {
        await memoryProvider.ensureBank(config.hindsightBankId);
        memories = await memoryProvider.listBankMemories(config.hindsightBankId, 200);
        session.hydrateFromMemories(memories);
      } catch {
        memories = [];
      }
    }
    const outcomes = session.getOutcomes();
    return {
      memories,
      outcomes,
      learning_curve: computeLearningCurve(session.scenario, outcomes, memories),
    };
  });

  app.post('/api/advise', async (req, reply) => {
    const parsed = AdviseRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid advise request', issues: parsed.error.issues });
    }

    const storm = session.scenario.storms.find((s) => s.id === parsed.data.storm_id);
    if (!storm) {
      return reply.status(404).send({ error: `Unknown storm ID: ${parsed.data.storm_id}` });
    }

    const result = await adviseOnStorm({
      memoryProvider,
      bankId: config.hindsightBankId,
      groq: groqConfig,
      storm,
      satellites: session.scenario.satellites,
      mode: parsed.data.mode,
    });

    // Optional Band room broadcast if configured
    if (config.bandApiKey && config.bandRoomId) {
      void relayStormAlertToBand(
        {
          apiKey: config.bandApiKey,
          roomId: config.bandRoomId,
          baseUrl: config.bandBaseUrl,
        },
        `[STORM MEMORY] Advisory generated for ${storm.name} (${storm.forecast_level}, Kp ${storm.kp_forecast}). Recalled ${result.storm_memory.recalled_memories.length} memories.`
      );
    }

    return result;
  });

  app.post('/api/outcome', async (req, reply) => {
    const parsed = OutcomeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid outcome request', issues: parsed.error.issues });
    }

    try {
      const result = await session.recordDecisionAndRetain({
        memoryProvider,
        bankId: config.hindsightBankId,
        input: parsed.data,
      });

      if (result.retain_error) {
        return reply.status(502).send({
          ...result,
          error: result.retain_error,
        });
      }

      return result;
    } catch (err) {
      return reply.status(400).send({
        error: err instanceof Error ? err.message : 'Failed to record outcome',
      });
    }
  });

  app.post('/api/reset', async (req, reply) => {
    const parsed = ResetRequestSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid reset request' });
    }

    const hsHealth = await memoryProvider.healthCheck();
    if (!hsHealth.reachable) {
      return reply.status(503).send({
        error:
          hsHealth.error ??
          'Cannot reset Hindsight bank: self-hosted Hindsight server is unreachable.',
      });
    }

    try {
      const res = await session.resetAndReplay({
        memoryProvider,
        bankId: config.hindsightBankId,
        groq: groqConfig,
        replayAll: parsed.data.replay_all,
      });
      const outcomes = session.getOutcomes();
      return {
        reset: true,
        replayed_storms: res.replayedStorms,
        memories: res.memories,
        outcomes,
        learning_curve: computeLearningCurve(session.scenario, outcomes, res.memories),
      };
    } catch (err) {
      return reply.status(500).send({
        error: err instanceof Error ? err.message : 'Reset and replay failed',
      });
    }
  });

  return app;
}

async function start() {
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

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
  void start();
}
