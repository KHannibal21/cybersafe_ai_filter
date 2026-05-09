import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HapticTab } from '@/components/haptic-tab';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.tint,
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarStyle: {
            paddingBottom: insets.bottom,
            height: 60 + insets.bottom,
            backgroundColor: colors.background,
            borderTopWidth: 0.5,
            borderTopColor: colors.icon + '20',
          },
          tabBarItemStyle: {
            paddingVertical: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '500',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Басты',
            tabBarIcon: ({ color }) => (
              <MaterialIcons size={26} name="home" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="text-check"
          options={{
            title: 'Мәтін',
            tabBarIcon: ({ color }) => (
              <MaterialIcons size={26} name="text-fields" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="link-check"
          options={{
            title: 'Сілтеме',
            tabBarIcon: ({ color }) => (
              <MaterialIcons size={26} name="link" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            title: 'Тарих',
            tabBarIcon: ({ color }) => (
              <MaterialIcons size={26} name="history" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="info"
          options={{
            title: 'Ақпарат',
            tabBarIcon: ({ color }) => (
              <MaterialIcons size={26} name="info" color={color} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}