import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { Calendar, ChartLine, House, List, type IconProps } from '@/components/icons';
import { colors, fonts } from '@/theme';

function tabIcon(Icon: (props: IconProps) => React.JSX.Element) {
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon color={String(color)} size={22} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg.app },
        tabBarActiveTintColor: colors.text.primary,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: colors.bg.app,
          borderTopColor: colors.border.default,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: tabIcon(House) }} />
      <Tabs.Screen name="routines" options={{ title: 'Fichas', tabBarIcon: tabIcon(List) }} />
      <Tabs.Screen name="history" options={{ title: 'Histórico', tabBarIcon: tabIcon(Calendar) }} />
      <Tabs.Screen
        name="progress"
        options={{ title: 'Progresso', tabBarIcon: tabIcon(ChartLine) }}
      />
    </Tabs>
  );
}
