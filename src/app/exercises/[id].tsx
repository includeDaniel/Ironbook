import { useLocalSearchParams } from 'expo-router';

import { ExerciseDetailScreen } from '@/features/exercises/ui/exercise-detail-screen';

export default function ExerciseDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ExerciseDetailScreen id={id} />;
}
