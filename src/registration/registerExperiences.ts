import {
  experienceRegistry,
  type ExperienceRegistry,
} from '../core/registery/ExperienceRegistry';
import { registerConsultationV1 } from '../experience/consultation/v1';
import { registerGemstoneV1 } from '../experience/gemstone/v1';
import { registerTarotV1 } from '../experience/tarot/v1';
import { registerTarotV2 } from '../experience/tarot/v2';

let isDefaultRegistryInitialized = false;

/**
 * Explicitly registers all experience modules into the provided registry.
 * Preferred over implicit module-import side effects so registration order
 * and lifecycle are deterministic and testable.
 */
export function registerAllExperiences(
  registry: ExperienceRegistry = experienceRegistry,
): void {
  registerTarotV1(registry);
  registerTarotV2(registry);
  registerGemstoneV1(registry);
  registerConsultationV1(registry);
}

/**
 * One-time application bootstrap guard for the default singleton registry.
 * Prevents duplicate registrations across React StrictMode or re-renders.
 */
export function initializeExperienceRegistry(): void {
  if (isDefaultRegistryInitialized) {
    return;
  }

  registerAllExperiences(experienceRegistry);
  isDefaultRegistryInitialized = true;
}

/**
 * Resets bootstrap guard (intended for unit tests only).
 */
export function resetExperienceRegistrationStateForTests(): void {
  isDefaultRegistryInitialized = false;
  experienceRegistry.clear();
}
