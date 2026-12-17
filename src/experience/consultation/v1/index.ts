import {
  experienceRegistry,
  type ExperienceRegistry,
} from '../../../core/registery/ExperienceRegistry';
import { ConsultationExperience } from './ConsultationExperience';

export function registerConsultationV1(
  registry: ExperienceRegistry = experienceRegistry,
): void {
  registry.register({
    id: 'consultation',
    version: 'v1',
    component: ConsultationExperience,
  });
}

export { ConsultationExperience };
export * from './consultation.types';
