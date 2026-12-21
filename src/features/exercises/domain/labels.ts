/** Portuguese labels for the muscle and equipment ids used in the database. */
export const MUSCLE_LABELS: Record<string, string> = {
  abdominals: 'Abdômen',
  abductors: 'Abdutores',
  adductors: 'Adutores',
  biceps: 'Bíceps',
  calves: 'Panturrilha',
  chest: 'Peito',
  forearms: 'Antebraço',
  glutes: 'Glúteos',
  hamstrings: 'Posterior de coxa',
  lats: 'Dorsais',
  'lower back': 'Lombar',
  'middle back': 'Costas (meio)',
  neck: 'Pescoço',
  quadriceps: 'Quadríceps',
  shoulders: 'Ombros',
  traps: 'Trapézio',
  triceps: 'Tríceps',
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  barbell: 'Barra',
  'body only': 'Peso corporal',
  cable: 'Polia',
  dumbbell: 'Halteres',
  'e-z curl bar': 'Barra W',
  machine: 'Máquina',
  kettlebells: 'Kettlebell',
  bands: 'Elástico',
  other: 'Outro',
};

/** Choices in the exercise form, sorted by their Portuguese label. */
export const MUSCLE_OPTIONS = Object.entries(MUSCLE_LABELS)
  .map(([id, label]) => ({ id, label }))
  .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

export const EQUIPMENT_OPTIONS = Object.entries(EQUIPMENT_LABELS).map(([id, label]) => ({
  id,
  label,
}));

export function muscleLabel(muscle: string): string {
  return MUSCLE_LABELS[muscle] ?? muscle;
}

export function equipmentLabel(equipment: string | null | undefined): string {
  if (!equipment) return 'Sem equipamento';
  return EQUIPMENT_LABELS[equipment] ?? equipment;
}

/** Filter groups shown in the library, each covering one or more muscles. */
export const MUSCLE_GROUPS = [
  { id: 'chest', label: 'Peito', muscles: ['chest'] },
  { id: 'back', label: 'Costas', muscles: ['lats', 'middle back', 'lower back', 'traps'] },
  { id: 'shoulders', label: 'Ombros', muscles: ['shoulders'] },
  { id: 'biceps', label: 'Bíceps', muscles: ['biceps', 'forearms'] },
  { id: 'triceps', label: 'Tríceps', muscles: ['triceps'] },
  {
    id: 'legs',
    label: 'Pernas',
    muscles: ['quadriceps', 'hamstrings', 'adductors', 'abductors', 'calves'],
  },
  { id: 'glutes', label: 'Glúteos', muscles: ['glutes'] },
  { id: 'abs', label: 'Abdômen', muscles: ['abdominals'] },
] as const;

export type MuscleGroupId = (typeof MUSCLE_GROUPS)[number]['id'];

export function musclesForGroup(groupId: MuscleGroupId): readonly string[] {
  return MUSCLE_GROUPS.find((group) => group.id === groupId)?.muscles ?? [];
}
