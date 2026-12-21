import { useLocalSearchParams } from 'expo-router';

import { ExerciseProgressScreen } from '@/features/progress/ui/exercise-progress-screen';

export default function ExerciseProgressRoute() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  return <ExerciseProgressScreen exerciseId={exerciseId} />;
}
