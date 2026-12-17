import {
  experienceRegistry,
  type ExperienceRegistry,
} from '../../../core/registery/ExperienceRegistry';
import { GemstoneExperience } from './GemstoneExperience';

export function registerGemstoneV1(
  registry: ExperienceRegistry = experienceRegistry,
): void {
  registry.register({
    id: 'gemstone',
    version: 'v1',
    component: GemstoneExperience,
  });
}

export { GemstoneExperience };
export * from './gemstone.types';
