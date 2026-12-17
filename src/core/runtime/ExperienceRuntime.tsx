import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  getStatusDisplayMeta,
  transitionStatus,
} from '../lifecycle/ExperienceLifecycle';
import {
  experienceRegistry,
  type ExperienceRegistry,
} from '../registery/ExperienceRegistry';
import { resolveExperience } from '../resolver/VersionResolver';
import type {
  ExperienceDefinition,
  ExperienceStatus,
} from '../types/experience.types';
import { ExperienceErrorBoundary } from './ExperienceErrorBoundary';
import { ExperienceRenderer } from './ExperienceRenderer';

export interface ExperienceRuntimeProps {
  definition: ExperienceDefinition;
  registry?: ExperienceRegistry;
  onStatusChange?: (instanceKey: string, status: ExperienceStatus) => void;
}

function formatExperienceTitle(id: string): string {
  if (!id) {
    return 'Unknown Experience';
  }
  return id.charAt(0).toUpperCase() + id.slice(1);
}

/**
 * Core Experience Runtime — orchestrates a single ExperienceDefinition.
 *
 * Responsibilities:
 * - Respects enabled flag (disabled experiences are not rendered)
 * - Resolves exact (experience, version) from ExperienceRegistry via VersionResolver
 * - Manages common lifecycle state machine independently per experience
 * - Passes opaque config directly to the experience module
 * - Isolates synchronous rendering errors via ExperienceErrorBoundary
 *
 * Strictly contains ZERO experience-specific business logic, API calls, or config parsing.
 */
export function ExperienceRuntime({
  definition,
  registry = experienceRegistry,
  onStatusChange,
}: ExperienceRuntimeProps) {
  const resolution = useMemo(
    () => resolveExperience(definition, registry),
    [definition, registry],
  );

  const instanceKey = `${definition.experience}@${definition.version}`;

  const [status, setStatus] = useState<ExperienceStatus>(() =>
    resolution.ok ? 'initializing' : 'failed',
  );

  const prevIdentityRef = useRef({
    instanceKey,
    ok: resolution.ok,
  });

  useEffect(() => {
    const prev = prevIdentityRef.current;
    if (prev.instanceKey !== instanceKey || prev.ok !== resolution.ok) {
      prevIdentityRef.current = { instanceKey, ok: resolution.ok };
      setStatus(resolution.ok ? 'initializing' : 'failed');
    }
  }, [instanceKey, resolution.ok]);

  useEffect(() => {
    if (!definition.enabled) {
      return;
    }
    onStatusChange?.(instanceKey, status);
  }, [definition.enabled, instanceKey, onStatusChange, status]);

  const handleStatusChange = useCallback((nextStatus: ExperienceStatus) => {
    setStatus(currentStatus => {
      const result = transitionStatus(currentStatus, nextStatus);
      return result.status;
    });
  }, []);

  const handleBoundaryError = useCallback(() => {
    setStatus('failed');
  }, []);

  const handleBoundaryReset = useCallback(() => {
    setStatus('initializing');
  }, []);

  if (!definition.enabled) {
    return null;
  }

  const statusMeta = getStatusDisplayMeta(status);

  return (
    <View
      style={styles.card}
      testID={`experience-runtime-${definition.experience}-${definition.version}`}
    >
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <Text style={styles.title}>
            {formatExperienceTitle(definition.experience)}
          </Text>
          <View style={styles.versionBadge}>
            <Text style={styles.versionBadgeText}>{definition.version}</Text>
          </View>
          <Text style={styles.entryPointText}>• {definition.entryPoint}</Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusMeta.backgroundColor },
          ]}
          testID={`experience-status-${definition.experience}-${definition.version}`}
        >
          <Text style={[styles.statusText, { color: statusMeta.textColor }]}>
            {statusMeta.label}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {resolution.ok ? (
          <ExperienceErrorBoundary
            key={instanceKey}
            experienceId={definition.experience}
            version={definition.version}
            onError={handleBoundaryError}
            onReset={handleBoundaryReset}
          >
            <ExperienceRenderer
              module={resolution.module}
              config={definition.config}
              onStatusChange={handleStatusChange}
            />
          </ExperienceErrorBoundary>
        ) : (
          <View
            style={styles.fallbackBox}
            testID={`experience-unresolved-${definition.experience}-${definition.version}`}
          >
            <Text style={styles.fallbackTitle}>
              {resolution.reason === 'UNSUPPORTED_VERSION'
                ? 'Unsupported Experience Version'
                : 'Unknown Experience'}
            </Text>
            <Text style={styles.fallbackMessage}>{resolution.message}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  versionBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  versionBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  entryPointText: {
    fontSize: 12,
    color: '#64748B',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    gap: 8,
  },
  fallbackBox: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FDBA74',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    gap: 4,
  },
  fallbackTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9A3412',
  },
  fallbackMessage: {
    fontSize: 12,
    color: '#C2410C',
  },
});
