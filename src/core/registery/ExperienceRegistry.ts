import type {
  ExperienceKey,
  ExperienceModule,
} from '../types/experience.types';

export class DuplicateExperienceRegistrationError extends Error {
  public readonly experienceKey: ExperienceKey;

  constructor(key: ExperienceKey) {
    super(`Experience "${key}" is already registered.`);
    this.name = 'DuplicateExperienceRegistrationError';
    this.experienceKey = key;
  }
}

export class InvalidExperienceModuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidExperienceModuleError';
  }
}

export function createExperienceKey(id: string, version: string): ExperienceKey {
  const normalizedId = id.trim();
  const normalizedVersion = version.trim();

  if (!normalizedId || !normalizedVersion) {
    throw new InvalidExperienceModuleError(
      'Experience id and version must be non-empty strings.',
    );
  }

  return `${normalizedId}@${normalizedVersion}`;
}

/**
 * Central Experience Registry backed by Map.
 * Pure lookup & registration store — contains zero experience-specific business logic.
 */
export class ExperienceRegistry {
  private readonly modules = new Map<ExperienceKey, ExperienceModule>();

  public register(module: ExperienceModule): void {
    if (!module || typeof module.component !== 'function') {
      throw new InvalidExperienceModuleError(
        'Experience module must provide a valid React component.',
      );
    }

    const key = createExperienceKey(module.id, module.version);

    if (this.modules.has(key)) {
      throw new DuplicateExperienceRegistrationError(key);
    }

    this.modules.set(key, {
      id: module.id.trim(),
      version: module.version.trim(),
      component: module.component,
    });
  }

  public resolve(id: string, version: string): ExperienceModule | undefined {
    const trimmedId = id.trim();
    const trimmedVersion = version.trim();

    if (!trimmedId || !trimmedVersion) {
      return undefined;
    }

    const key: ExperienceKey = `${trimmedId}@${trimmedVersion}`;
    return this.modules.get(key);
  }

  public has(id: string, version: string): boolean {
    return this.resolve(id, version) !== undefined;
  }

  public hasExperience(id: string): boolean {
    const trimmedId = id.trim();
    if (!trimmedId) {
      return false;
    }

    for (const module of this.modules.values()) {
      if (module.id === trimmedId) {
        return true;
      }
    }

    return false;
  }

  public getVersions(id: string): string[] {
    const trimmedId = id.trim();
    if (!trimmedId) {
      return [];
    }

    const versions: string[] = [];
    for (const module of this.modules.values()) {
      if (module.id === trimmedId) {
        versions.push(module.version);
      }
    }

    return versions;
  }

  public getAll(): ExperienceModule[] {
    return Array.from(this.modules.values());
  }

  public clear(): void {
    this.modules.clear();
  }
}

export const experienceRegistry = new ExperienceRegistry();
