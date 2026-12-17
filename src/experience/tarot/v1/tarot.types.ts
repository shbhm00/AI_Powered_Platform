export type TarotDeck = 'classic' | 'modern';

export interface TarotConfig {
  deck: TarotDeck;
  maxCards: number;
}

export interface TarotCard {
  id: string;
  name: string;
  arcana: 'Major' | 'Minor';
  orientation: 'upright' | 'reversed';
  meaning: string;
}

export type TarotConfigValidationResult =
  | { valid: true; config: TarotConfig }
  | { valid: false; error: string };

const VALID_DECKS: readonly TarotDeck[] = ['classic', 'modern'];
const MIN_CARDS = 1;
const MAX_CARDS = 10;

/**
 * Tarot owns validation and interpretation of its backend config payload.
 */
export function validateTarotConfig(
  rawConfig: Record<string, unknown>,
): TarotConfigValidationResult {
  if (!rawConfig || typeof rawConfig !== 'object') {
    return {
      valid: false,
      error: 'Tarot configuration is missing or malformed.',
    };
  }

  const { deck, maxCards } = rawConfig;

  if (typeof deck !== 'string' || !VALID_DECKS.includes(deck as TarotDeck)) {
    return {
      valid: false,
      error: `Invalid tarot deck "${String(deck)}". Expected one of: ${VALID_DECKS.join(', ')}.`,
    };
  }

  if (
    typeof maxCards !== 'number' ||
    !Number.isInteger(maxCards) ||
    maxCards < MIN_CARDS ||
    maxCards > MAX_CARDS
  ) {
    return {
      valid: false,
      error: `Invalid maxCards "${String(maxCards)}". Expected an integer between ${MIN_CARDS} and ${MAX_CARDS}.`,
    };
  }

  return {
    valid: true,
    config: {
      deck: deck as TarotDeck,
      maxCards,
    },
  };
}
