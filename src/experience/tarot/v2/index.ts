import {
  experienceRegistry,
  type ExperienceRegistry,
} from '../../../core/registery/ExperienceRegistry';
import { TarotExperienceV2 } from './TarotExperienceV2';

export function registerTarotV2(
  registry: ExperienceRegistry = experienceRegistry,
): void {
  registry.register({
    id: 'tarot',
    version: 'v2',
    component: TarotExperienceV2,
  });
}

export { TarotExperienceV2 };
