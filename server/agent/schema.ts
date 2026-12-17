import { z } from 'zod';
import {
  FleetAdviceResponseSchema,
  PostureActionSchema,
  SpacecraftRecommendationSchema,
  type RecalledMemoryItem,
  type SpacecraftRecommendation,
} from '../../shared/types.js';

export { FleetAdviceResponseSchema, PostureActionSchema, SpacecraftRecommendationSchema };

export interface ValidatedAdviceResult {
  recommendations: SpacecraftRecommendation[];
  rejectedCitations: Array<{ spacecraft_id: string; invalid_id: string }>;
}

/**
 * Validates raw JSON output from Groq against FleetAdviceResponseSchema,
 * and ensures every cited memory_id actually exists in the recalled memories set.
 * Never allows fabricated memory IDs to pass through to the UI.
 */
export function validateAndVerifyAdvice(
  rawJson: unknown,
  expectedSpacecraftIds: string[],
  recalledMemories: RecalledMemoryItem[]
): ValidatedAdviceResult {
  const parsed = FleetAdviceResponseSchema.parse(rawJson);
  const validMemoryIds = new Set(recalledMemories.map((m) => m.id));
  const expectedSet = new Set(expectedSpacecraftIds);
  const rejectedCitations: Array<{ spacecraft_id: string; invalid_id: string }> = [];

  const normalizedMap = new Map<string, SpacecraftRecommendation>();

  for (const rec of parsed.recommendations) {
    if (!expectedSet.has(rec.spacecraft_id)) continue;

    const verifiedIds: string[] = [];
    for (const memId of rec.memory_ids) {
      if (validMemoryIds.has(memId)) {
        if (!verifiedIds.includes(memId)) {
          verifiedIds.push(memId);
        }
      } else {
        rejectedCitations.push({ spacecraft_id: rec.spacecraft_id, invalid_id: memId });
      }
    }

    normalizedMap.set(rec.spacecraft_id, {
      ...rec,
      confidence: Number(rec.confidence.toFixed(2)),
      memory_ids: verifiedIds,
    });
  }

  if (normalizedMap.size !== expectedSpacecraftIds.length) {
    const missing = expectedSpacecraftIds.filter((id) => !normalizedMap.has(id));
    throw new z.ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: ['recommendations'],
        message: `Missing recommendations for spacecraft: ${missing.join(', ')}`,
      },
    ]);
  }

  return {
    recommendations: expectedSpacecraftIds.map((id) => normalizedMap.get(id)!),
    rejectedCitations,
  };
}
