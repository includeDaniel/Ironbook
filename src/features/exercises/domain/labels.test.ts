import seed from '../data/seed-exercises.json';
import {
  EQUIPMENT_LABELS,
  MUSCLE_GROUPS,
  MUSCLE_LABELS,
  equipmentLabel,
  muscleLabel,
} from './labels';

describe('labels', () => {
  it('translates known ids and falls back to the raw id', () => {
    expect(muscleLabel('chest')).toBe('Peito');
    expect(muscleLabel('unknown')).toBe('unknown');
    expect(equipmentLabel('cable')).toBe('Polia');
    expect(equipmentLabel(null)).toBe('Sem equipamento');
  });

  it('covers every muscle and equipment used by the seed', () => {
    for (const exercise of seed) {
      expect(MUSCLE_LABELS).toHaveProperty([exercise.primaryMuscle]);
      expect(EQUIPMENT_LABELS).toHaveProperty([exercise.equipment]);
    }
  });

  it('puts every seed exercise in a muscle group filter', () => {
    const grouped = new Set<string>(MUSCLE_GROUPS.flatMap((group) => group.muscles));
    for (const exercise of seed) {
      expect(grouped).toContain(exercise.primaryMuscle);
    }
  });
});
