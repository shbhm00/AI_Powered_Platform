import type { TarotCard, TarotConfig, TarotDeck } from './tarot.types';

const DECK_CATALOG: Record<TarotDeck, readonly TarotCard[]> = {
  classic: [
    {
      id: 'classic-1',
      name: 'The Fool',
      arcana: 'Major',
      orientation: 'upright',
      meaning: 'New beginnings, curiosity, and stepping into an open path.',
    },
    {
      id: 'classic-2',
      name: 'The High Priestess',
      arcana: 'Major',
      orientation: 'upright',
      meaning: 'Intuition, quiet clarity, and trusting inner judgment.',
    },
    {
      id: 'classic-3',
      name: 'The Sun',
      arcana: 'Major',
      orientation: 'upright',
      meaning: 'Vitality, confidence, and positive momentum ahead.',
    },
    {
      id: 'classic-4',
      name: 'Wheel of Fortune',
      arcana: 'Major',
      orientation: 'upright',
      meaning: 'Turning points, cycles shifting in your favor.',
    },
    {
      id: 'classic-5',
      name: 'The Star',
      arcana: 'Major',
      orientation: 'upright',
      meaning: 'Renewal, calm direction, and long-term optimism.',
    },
  ],
  modern: [
    {
      id: 'modern-1',
      name: 'The Catalyst',
      arcana: 'Major',
      orientation: 'upright',
      meaning: 'Creative disruption and purposeful change.',
    },
    {
      id: 'modern-2',
      name: 'The Compass',
      arcana: 'Major',
      orientation: 'upright',
      meaning: 'Alignment between daily choices and core priorities.',
    },
    {
      id: 'modern-3',
      name: 'Ace of Sparks',
      arcana: 'Minor',
      orientation: 'upright',
      meaning: 'Fresh energy for an idea ready to launch.',
    },
    {
      id: 'modern-4',
      name: 'Six of Tides',
      arcana: 'Minor',
      orientation: 'reversed',
      meaning: 'Release old habits that no longer fit current goals.',
    },
    {
      id: 'modern-5',
      name: 'The Horizon',
      arcana: 'Major',
      orientation: 'upright',
      meaning: 'Steady growth and clear perspective on what comes next.',
    },
  ],
};

export interface DrawTarotCardsOptions {
  delayMs?: number;
  simulateFailure?: boolean;
}

/**
 * Tarot-owned mock API layer. Completely decoupled from the core runtime.
 */
export async function drawTarotCards(
  config: TarotConfig,
  options: DrawTarotCardsOptions = {},
): Promise<TarotCard[]> {
  const { delayMs = 350, simulateFailure = false } = options;

  await new Promise<void>(resolve => setTimeout(resolve, delayMs));

  if (simulateFailure) {
    throw new Error('Tarot reading service is temporarily unavailable.');
  }

  const deckCards = DECK_CATALOG[config.deck];
  return deckCards.slice(0, config.maxCards).map(card => ({ ...card }));
}
