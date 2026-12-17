import type {
  GemstoneConfig,
  GemstoneRecommendation,
  GemstoneRecommendationMode,
} from './gemstone.types';

const RECOMMENDATIONS_BY_MODE: Record<
  GemstoneRecommendationMode,
  readonly GemstoneRecommendation[]
> = {
  personalized: [
    {
      id: 'gem-1',
      name: 'Yellow Sapphire (Pukhraj)',
      planet: 'Jupiter',
      wearingDay: 'Thursday',
      benefit: 'Supports wisdom, career clarity, and steady expansion.',
    },
    {
      id: 'gem-2',
      name: 'Emerald (Panna)',
      planet: 'Mercury',
      wearingDay: 'Wednesday',
      benefit: 'Strengthens communication, focus, and analytical decisions.',
    },
  ],
  basic: [
    {
      id: 'gem-basic-1',
      name: 'Pearl (Moti)',
      planet: 'Moon',
      wearingDay: 'Monday',
      benefit: 'Promotes emotional balance and calm daily rhythm.',
    },
  ],
};

export interface FetchGemstoneOptions {
  attempt?: number;
  delayMs?: number;
  forceFail?: boolean;
}

/**
 * Gemstone-owned mock API.
 * Intentionally rejects on the initial attempt (attempt === 1) to demonstrate
 * isolated experience-level API failure, then succeeds on retry (attempt >= 2)
 * unless forceFail is explicitly enabled.
 */
export async function fetchGemstoneRecommendations(
  config: GemstoneConfig,
  options: FetchGemstoneOptions = {},
): Promise<GemstoneRecommendation[]> {
  const { attempt = 1, delayMs = 250, forceFail = false } = options;

  await new Promise<void>(resolve => setTimeout(resolve, delayMs));

  if (forceFail || attempt <= 1) {
    throw new Error('Unable to fetch recommendations');
  }

  return RECOMMENDATIONS_BY_MODE[config.recommendationMode].map(item => ({
    ...item,
  }));
}
