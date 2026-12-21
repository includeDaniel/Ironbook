import { useLocalSearchParams } from 'expo-router';

import { SessionDetailScreen } from '@/features/history/ui/session-detail-screen';

export default function SessionDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SessionDetailScreen id={id} />;
}
