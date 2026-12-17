import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { ExperienceProps } from '../../../core/types/experience.types';
import { drawTarotCards } from './tarot.api';
import { validateTarotConfig, type TarotCard } from './tarot.types';

export function TarotExperience({ config, onStatusChange }: ExperienceProps) {
  const validation = useMemo(() => validateTarotConfig(config), [config]);

  const [cards, setCards] = useState<TarotCard[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!validation.valid) {
      onStatusChangeRef.current('failed');
      return;
    }

    onStatusChangeRef.current('loading');
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        onStatusChangeRef.current('ready');
      }
    }, 80);

    return () => {
      clearTimeout(timer);
    };
  }, [validation]);

  const handleDrawCards = useCallback(async () => {
    if (!validation.valid || isDrawing) {
      return;
    }

    setIsDrawing(true);
    setErrorMessage(null);
    onStatusChangeRef.current('loading');

    try {
      const drawnCards = await drawTarotCards(validation.config);
      if (!isMountedRef.current) {
        return;
      }
      setCards(drawnCards);
      setIsDrawing(false);
      onStatusChangeRef.current('completed');
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to draw tarot cards right now.';
      setErrorMessage(message);
      setIsDrawing(false);
      onStatusChangeRef.current('failed');
    }
  }, [validation, isDrawing]);

  if (!validation.valid) {
    return (
      <View style={styles.errorBox} testID="tarot-config-error">
        <Text style={styles.errorTitle}>Invalid Tarot Configuration</Text>
        <Text style={styles.errorText}>{validation.error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="tarot-v1-experience">
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          Deck: <Text style={styles.metaValue}>{validation.config.deck}</Text>
        </Text>
        <Text style={styles.metaText}>
          Max Cards:{' '}
          <Text style={styles.metaValue}>{validation.config.maxCards}</Text>
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.button, isDrawing && styles.buttonDisabled]}
        onPress={handleDrawCards}
        disabled={isDrawing}
        accessibilityRole="button"
        testID="tarot-draw-button"
      >
        <Text style={styles.buttonText}>
          {isDrawing
            ? 'Drawing Cards...'
            : cards.length > 0
              ? 'Draw Cards Again'
              : 'Draw Cards'}
        </Text>
      </TouchableOpacity>

      {isDrawing ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color="#4F46E5" />
          <Text style={styles.loadingText}>Shuffling {validation.config.deck} deck...</Text>
        </View>
      ) : null}

      {errorMessage ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {cards.length > 0 && !isDrawing ? (
        <View style={styles.cardList} testID="tarot-cards-list">
          {cards.map((card, index) => (
            <View key={card.id} style={styles.cardItem}>
              <Text style={styles.cardTitle}>
                {index + 1}. {card.name} ({card.arcana} • {card.orientation})
              </Text>
              <Text style={styles.cardMeaning}>{card.meaning}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#475569',
  },
  metaValue: {
    fontWeight: '700',
    color: '#0F172A',
  },
  button: {
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#475569',
  },
  cardList: {
    gap: 8,
  },
  cardItem: {
    backgroundColor: '#EEF2FF',
    borderRadius: 6,
    padding: 10,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#312E81',
    marginBottom: 2,
  },
  cardMeaning: {
    fontSize: 12,
    color: '#3730A3',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 2,
  },
  errorText: {
    fontSize: 12,
    color: '#B91C1C',
  },
});
