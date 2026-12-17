import React from 'react';
import type {
  ExperienceModule,
  ExperienceStatus,
} from '../types/experience.types';

export interface ExperienceRendererProps {
  module: ExperienceModule;
  config: Record<string, unknown>;
  onStatusChange: (status: ExperienceStatus) => void;
}

/**
 * Pure delegation boundary that mounts the resolved ExperienceModule
 * and forwards opaque backend configuration without inspecting it.
 */
export function ExperienceRenderer({
  module,
  config,
  onStatusChange,
}: ExperienceRendererProps) {
  const ExperienceComponent = module.component;

  return (
    <ExperienceComponent config={config} onStatusChange={onStatusChange} />
  );
}
