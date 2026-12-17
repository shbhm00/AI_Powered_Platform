import type {
  ExperienceBackendResponse,
  ExperienceDefinition,
} from '../core/types/experience.types';

export type MockBackendScenario = 'default' | 'versioning_and_edge_cases';

export const DEFAULT_EXPERIENCE_DEFINITIONS: readonly ExperienceDefinition[] = [
  {
    experience: 'tarot',
    version: 'v1',
    entryPoint: 'chat',
    enabled: true,
    config: {
      deck: 'classic',
      maxCards: 3,
    },
  },
  {
    experience: 'gemstone',
    version: 'v1',
    entryPoint: 'chat',
    enabled: true,
    config: {
      recommendationMode: 'personalized',
    },
  },
  {
    experience: 'consultation',
    version: 'v1',
    entryPoint: 'chat',
    enabled: true,
    config: {
      mode: 'human_astrologer',
    },
  },
];

/**
 * Pure configuration payload showcasing version coexistence (tarot v1 & v2),
 * unsupported version (tarot v3), unknown experience ID, and disabled experience.
 * Contains zero experience-specific business logic.
 */
export const VERSIONING_DEMO_DEFINITIONS: readonly ExperienceDefinition[] = [
  {
    experience: 'tarot',
    version: 'v1',
    entryPoint: 'chat',
    enabled: true,
    config: {
      deck: 'classic',
      maxCards: 3,
    },
  },
  {
    experience: 'tarot',
    version: 'v2',
    entryPoint: 'chat',
    enabled: true,
    config: {
      deck: 'modern',
      maxCards: 5,
    },
  },
  {
    experience: 'tarot',
    version: 'v3',
    entryPoint: 'chat',
    enabled: true,
    config: {
      deck: 'modern',
      maxCards: 3,
    },
  },
  {
    experience: 'panchang',
    version: 'v1',
    entryPoint: 'chat',
    enabled: true,
    config: {
      timezone: 'Asia/Kolkata',
    },
  },
  {
    experience: 'consultation',
    version: 'v1',
    entryPoint: 'chat',
    enabled: false,
    config: {
      mode: 'human_astrologer',
    },
  },
];

export interface FetchExperiencesOptions {
  scenario?: MockBackendScenario;
  delayMs?: number;
  overrideDefinitions?: ExperienceDefinition[];
}

function cloneDefinitions(
  definitions: readonly ExperienceDefinition[],
): ExperienceDefinition[] {
  return definitions.map(def => ({
    ...def,
    config: { ...def.config },
  }));
}

/**
 * Simulates an asynchronous backend API returning experience definitions.
 * Contains no experience-specific logic.
 */
export async function fetchExperienceDefinitions(
  options: FetchExperiencesOptions = {},
): Promise<ExperienceBackendResponse> {
  const { scenario = 'default', delayMs = 250, overrideDefinitions } = options;

  await new Promise<void>(resolve => setTimeout(resolve, delayMs));

  if (overrideDefinitions) {
    return {
      experiences: cloneDefinitions(overrideDefinitions),
    };
  }

  const source =
    scenario === 'versioning_and_edge_cases'
      ? VERSIONING_DEMO_DEFINITIONS
      : DEFAULT_EXPERIENCE_DEFINITIONS;

  return {
    experiences: cloneDefinitions(source),
  };
}
