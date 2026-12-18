import { useLocalSearchParams } from 'expo-router';

import { RoutineEditorScreen } from '@/features/routines/ui/routine-editor-screen';

export default function RoutineEditorRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoutineEditorScreen key={id} id={id} />;
}
