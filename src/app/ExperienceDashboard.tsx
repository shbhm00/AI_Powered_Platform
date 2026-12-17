import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getStatusDisplayMeta } from '../core/lifecycle/ExperienceLifecycle';
import { ExperienceRuntime } from '../core/runtime/ExperienceRuntime';
import type {
  ExperienceDefinition,
  ExperienceStatus,
} from '../core/types/experience.types';
import {
  fetchExperienceDefinitions,
  type MockBackendScenario,
} from '../services/mockBackend';

export function ExperienceDashboard() {
  const safeAreaInsets = useSafeAreaInsets();
  const [scenario, setScenario] = useState<MockBackendScenario>('default');
  const [definitions, setDefinitions] = useState<ExperienceDefinition[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, ExperienceStatus>>(
    {},
  );
  const [isFetchingConfig, setIsFetchingConfig] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDefinitions() {
      setIsFetchingConfig(true);
      setFetchError(null);
      setStatusMap({});

      try {
        const response = await fetchExperienceDefinitions({ scenario });
        if (cancelled) {
          return;
        }
        setDefinitions(response.experiences);
        setIsFetchingConfig(false);
      } catch (error) {
        if (cancelled) {
          return;
        }
        setFetchError(
          error instanceof Error
            ? error.message
            : 'Unable to load experience definitions.',
        );
        setIsFetchingConfig(false);
      }
    }

    loadDefinitions();

    return () => {
      cancelled = true;
    };
  }, [scenario]);

  const handleExperienceStatusChange = useCallback(
    (instanceKey: string, nextStatus: ExperienceStatus) => {
      setStatusMap(prev => {
        if (prev[instanceKey] === nextStatus) {
          return prev;
        }
        return {
          ...prev,
          [instanceKey]: nextStatus,
        };
      });
    },
    [],
  );

  const enabledDefinitions = definitions.filter(def => def.enabled);
  const disabledCount = definitions.length - enabledDefinitions.length;

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: safeAreaInsets.top,
          paddingBottom: safeAreaInsets.bottom,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={styles.brand}>MyNaksh</Text>
        <Text style={styles.subtitle}>AI Experience Orchestration Platform</Text>

        <View style={styles.scenarioRow}>
          <TouchableOpacity
            style={[
              styles.scenarioButton,
              scenario === 'default' && styles.scenarioButtonActive,
            ]}
            onPress={() => setScenario('default')}
            accessibilityRole="button"
          >
            <Text
              style={[
                styles.scenarioButtonText,
                scenario === 'default' && styles.scenarioButtonTextActive,
              ]}
            >
              Default Feed
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.scenarioButton,
              scenario === 'versioning_and_edge_cases' &&
                styles.scenarioButtonActive,
            ]}
            onPress={() => setScenario('versioning_and_edge_cases')}
            accessibilityRole="button"
          >
            <Text
              style={[
                styles.scenarioButtonText,
                scenario === 'versioning_and_edge_cases' &&
                  styles.scenarioButtonTextActive,
              ]}
            >
              Versioning & Edge Cases
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isFetchingConfig ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.centerText}>
            Fetching backend experience definitions...
          </Text>
        </View>
      ) : fetchError ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{fetchError}</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.summaryBox} testID="dashboard-status-summary">
            <Text style={styles.summaryTitle}>
              Active Experiences ({enabledDefinitions.length}
              {disabledCount > 0 ? ` • ${disabledCount} disabled` : ''})
            </Text>
            <View style={styles.summaryList}>
              {enabledDefinitions.map(def => {
                const key = `${def.experience}@${def.version}`;
                const currentStatus = statusMap[key] ?? 'initializing';
                const meta = getStatusDisplayMeta(currentStatus);

                return (
                  <View key={key} style={styles.summaryItem}>
                    <Text style={styles.summaryItemName}>
                      {def.experience} ({def.version})
                    </Text>
                    <Text
                      style={[
                        styles.summaryItemStatus,
                        { color: meta.textColor },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {definitions.map(definition => {
            const key = `${definition.experience}@${definition.version}`;
            return (
              <ExperienceRuntime
                key={key}
                definition={definition}
                onStatusChange={handleExperienceStatusChange}
              />
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  header: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  brand: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
    marginBottom: 10,
  },
  scenarioRow: {
    flexDirection: 'row',
    gap: 8,
  },
  scenarioButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#1E293B',
  },
  scenarioButtonActive: {
    backgroundColor: '#4F46E5',
  },
  scenarioButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  scenarioButtonTextActive: {
    color: '#FFFFFF',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 10,
  },
  centerText: {
    fontSize: 14,
    color: '#475569',
  },
  errorText: {
    fontSize: 14,
    color: '#B91C1C',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 32,
  },
  summaryBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  summaryList: {
    gap: 6,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryItemName: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '500',
  },
  summaryItemStatus: {
    fontSize: 12,
    fontWeight: '700',
  },
});
