import {
  createExperienceKey,
  experienceRegistry,
  type ExperienceRegistry,
} from '../registery/ExperienceRegistry';
import type {
  ExperienceDefinition,
  ExperienceResolutionResult,
} from '../types/experience.types';

/**
 * Resolves an ExperienceDefinition against the ExperienceRegistry using exact
 * (experienceId, version) matching. Never silently falls back to another version.
 */
export function resolveExperience(
  definition: Pick<ExperienceDefinition, 'experience' | 'version'>,
  registry: ExperienceRegistry = experienceRegistry,
): ExperienceResolutionResult {
  const experienceId = definition.experience?.trim() ?? '';
  const requestedVersion = definition.version?.trim() ?? '';

  if (!experienceId || !requestedVersion) {
    return {
      ok: false,
      reason: 'UNKNOWN_EXPERIENCE',
      experienceId,
      requestedVersion,
      message: 'Experience definition is missing a valid experience ID or version.',
    };
  }

  const matchedModule = registry.resolve(experienceId, requestedVersion);

  if (matchedModule) {
    return {
      ok: true,
      key: createExperienceKey(matchedModule.id, matchedModule.version),
      module: matchedModule,
    };
  }

  const availableVersions = registry.getVersions(experienceId);

  if (availableVersions.length > 0) {
    return {
      ok: false,
      reason: 'UNSUPPORTED_VERSION',
      experienceId,
      requestedVersion,
      availableVersions,
      message: `Unsupported version "${requestedVersion}" for experience "${experienceId}". Registered versions: ${availableVersions.join(', ')}.`,
    };
  }

  return {
    ok: false,
    reason: 'UNKNOWN_EXPERIENCE',
    experienceId,
    requestedVersion,
    message: `Unknown experience "${experienceId}" (version "${requestedVersion}"). No matching module is registered.`,
  };
}
