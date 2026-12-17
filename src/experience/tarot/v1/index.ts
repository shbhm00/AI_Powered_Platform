import {
  experienceRegistry,
  type ExperienceRegistry,
} from '../../../core/registery/ExperienceRegistry';
import { TarotExperience } from './TarotExperience';

export function registerTarotV1(
  registry: ExperienceRegistry = experienceRegistry,
): void {
  registry.register({
    id: 'tarot',
    version: 'v1',
    component: TarotExperience,
  });
}

export { TarotExperience };
export * from './tarot.types';
