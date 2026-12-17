export type GemstoneRecommendationMode = 'personalized' | 'basic';

export interface GemstoneConfig {
  recommendationMode: GemstoneRecommendationMode;
}

export interface GemstoneRecommendation {
  id: string;
  name: string;
  planet: string;
  wearingDay: string;
  benefit: string;
}

export type GemstoneConfigValidationResult =
  | { valid: true; config: GemstoneConfig }
  | { valid: false; error: string };

const VALID_MODES: readonly GemstoneRecommendationMode[] = [
  'personalized',
  'basic',
];

/**
 * Gemstone owns validation and meaning of its configuration schema.
 */
export function validateGemstoneConfig(
  rawConfig: Record<string, unknown>,
): GemstoneConfigValidationResult {
  if (!rawConfig || typeof rawConfig !== 'object') {
    return {
      valid: false,
      error: 'Gemstone configuration is missing or malformed.',
    };
  }

  const { recommendationMode } = rawConfig;

  if (
    typeof recommendationMode !== 'string' ||
    !VALID_MODES.includes(recommendationMode as GemstoneRecommendationMode)
  ) {
    return {
      valid: false,
      error: `Invalid recommendationMode "${String(recommendationMode)}". Expected one of: ${VALID_MODES.join(', ')}.`,
    };
  }

  return {
    valid: true,
    config: {
      recommendationMode: recommendationMode as GemstoneRecommendationMode,
    },
  };
}
