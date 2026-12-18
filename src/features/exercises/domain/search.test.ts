import { matchesSearch, normalizeForSearch } from './search';

describe('search', () => {
  it('normalizes case and accents', () => {
    expect(normalizeForSearch('  Flexão de Braço ')).toBe('flexao de braco');
  });

  it('matches words in any order, ignoring accents', () => {
    expect(matchesSearch('Supino inclinado com halteres', 'halter supino')).toBe(true);
    expect(matchesSearch('Tríceps corda', 'triceps')).toBe(true);
    expect(matchesSearch('Rosca direta', 'supino')).toBe(false);
  });

  it('matches everything for an empty query', () => {
    expect(matchesSearch('Leg press', '   ')).toBe(true);
  });
});
