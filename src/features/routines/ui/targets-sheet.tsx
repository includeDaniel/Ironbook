import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionList } from '@/components/action-list';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { Stepper } from '@/components/stepper';
import { spacing } from '@/theme';

import type { RoutineExerciseWithExercise } from '../data/routine-repository';
import { formatRest, type Targets } from '../domain/targets';

export interface TargetsSheetProps {
  item: RoutineExerciseWithExercise;
  isFirst: boolean;
  isLast: boolean;
  onSave: (targets: Targets) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onShowExercise: () => void;
  onClose: () => void;
}

/** Edits warm-up, preparation and working sets, reps and rest of one exercise in a routine. */
export function TargetsSheet({
  item,
  isFirst,
  isLast,
  onSave,
  onMove,
  onRemove,
  onShowExercise,
  onClose,
}: TargetsSheetProps) {
  const [targets, setTargets] = useState<Targets>({
    warmupSets: item.warmupSets,
    prepSets: item.prepSets,
    targetSets: item.targetSets,
    repsMin: item.repsMin,
    repsMax: item.repsMax,
    restSeconds: item.restSeconds,
  });
  const update = (patch: Partial<Targets>) => setTargets((current) => ({ ...current, ...patch }));

  return (
    <BottomSheet visible onClose={onClose} title={item.exercise.name}>
      <View style={styles.steppers}>
        <Stepper
          label="Aquecimento"
          value={targets.warmupSets}
          min={0}
          max={10}
          onChange={(value) => update({ warmupSets: value ?? 0 })}
        />
        <Stepper
          label="Preparação"
          value={targets.prepSets}
          min={0}
          max={10}
          onChange={(value) => update({ prepSets: value ?? 0 })}
        />
        <Stepper
          label="Séries válidas"
          value={targets.targetSets}
          min={1}
          max={20}
          onChange={(value) => update({ targetSets: value ?? 1 })}
        />
        <Stepper
          label="Reps mín."
          value={targets.repsMin}
          min={1}
          max={100}
          emptyLabel="–"
          onChange={(value) => update({ repsMin: value })}
        />
        <Stepper
          label="Reps máx."
          value={targets.repsMax}
          min={1}
          max={100}
          emptyLabel="falha"
          onChange={(value) => update({ repsMax: value })}
        />
        <Stepper
          label="Descanso"
          value={targets.restSeconds}
          step={15}
          min={15}
          max={600}
          format={formatRest}
          emptyLabel="–"
          onChange={(value) => update({ restSeconds: value })}
        />
      </View>
      <Button label="Salvar" onPress={() => onSave(targets)} />
      <ActionList
        actions={[
          { label: 'Como executar', onPress: onShowExercise },
          { label: 'Mover para cima', onPress: () => onMove(-1), disabled: isFirst },
          { label: 'Mover para baixo', onPress: () => onMove(1), disabled: isLast },
          { label: 'Remover da ficha', onPress: onRemove, destructive: true },
        ]}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  steppers: { gap: spacing.md },
});
