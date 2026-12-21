import { useLocalSearchParams } from 'expo-router';

import { SessionSummaryScreen } from '@/features/workouts/ui/session-summary-screen';

export default function SessionSummaryRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SessionSummaryScreen id={id} />;
}
