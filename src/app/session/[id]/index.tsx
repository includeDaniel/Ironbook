import { useLocalSearchParams } from 'expo-router';

import { LiveSessionScreen } from '@/features/workouts/ui/live-session-screen';

export default function LiveSessionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LiveSessionScreen id={id} />;
}
