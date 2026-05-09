import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInRight,
  Layout,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  clearHistory,
  deleteHistoryItem,
  getHistory,
  HistoryItem,
} from '@/services/historyService';

// ========== Утилита прозрачности ==========
const withAlpha = (hex: string, alpha: number) => {
  'worklet';
  let c = hex.slice(1);
  if (c.length === 3) {
    c = c.split('').map((ch) => ch + ch).join('');
  }
  const num = parseInt(c, 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export default function HistoryScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme ?? 'light'];
  const accentColor = '#0a7ea4';

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // ========== Загрузка истории ==========
  const loadHistory = useCallback(async () => {
    try {
      const data = await getHistory();
      setHistory(data);
    } catch (error) {
      console.error('Ошибка загрузки истории:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  }, [loadHistory]);

  const handleClearAll = useCallback(() => {
    if (history.length === 0) return;
    Alert.alert(
      'Тарихты тазалау',
      'Барлық тексерулерді өшіруге сенімдісіз бе?',
      [
        { text: 'Болдырмау', style: 'cancel' },
        {
          text: 'Тазалау',
          style: 'destructive',
          onPress: async () => {
            await clearHistory();
            setHistory([]);
          },
        },
      ]
    );
  }, [history.length]);

  const handleDeleteItem = useCallback((id: string) => {
    Alert.alert(
      'Жою',
      'Бұл жазбаны өшіруге сенімдісіз бе?',
      [
        { text: 'Болдырмау', style: 'cancel' },
        {
          text: 'Өшіру',
          style: 'destructive',
          onPress: async () => {
            await deleteHistoryItem(id);
            setHistory((prev) => prev.filter((item) => item.id !== id));
          },
        },
      ]
    );
  }, []);

  // ========== Форматирование даты ==========
  const formatDate = useCallback((timestamp: number) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleDateString('kk-KZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      // fallback для старых версий RN
      const date = new Date(timestamp);
      return `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1)
        .toString()
        .padStart(2, '0')}.${date.getFullYear()} ${date
        .getHours()
        .toString()
        .padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    }
  }, []);

  // ========== Хелперы для цветов/иконок (мемоизированы) ==========
  const getResultColor = useCallback((result: string) => {
    switch (result) {
      case 'safe':
        return '#34C759';
      case 'suspicious':
        return '#FF9500';
      case 'dangerous':
        return '#FF3B30';
      default:
        return colors.icon;
    }
  }, [colors.icon]);

  const getResultIcon = useCallback((result: string) => {
    switch (result) {
      case 'safe':
        return 'check-circle';
      case 'suspicious':
        return 'warning';
      case 'dangerous':
        return 'error';
      default:
        return 'help';
    }
  }, []);

  const getTypeIcon = useCallback((type: string) => {
    return type === 'text' ? 'text-fields' : 'link';
  }, []);

  const getResultLabel = useCallback((result: string) => {
    switch (result) {
      case 'safe':
        return 'Қауіпсіз';
      case 'suspicious':
        return 'Күмәнді';
      case 'dangerous':
        return 'Қауіпті';
      default:
        return '';
    }
  }, []);

  // ========== Обрезка контента ==========
  const truncateContent = useCallback((content: string, type: string) => {
    const maxLength = 30;
    if (type === 'link') {
      const withoutProtocol = content.replace(/^https?:\/\//, '');
      return withoutProtocol.length > maxLength
        ? withoutProtocol.slice(0, maxLength - 1) + '…'
        : withoutProtocol;
    }
    return content.length > maxLength
      ? content.slice(0, maxLength - 1) + '…'
      : content;
  }, []);

  // ========== Рендер элемента ==========
  const renderItem = useCallback(
    ({ item, index }: { item: HistoryItem; index: number }) => {
      const resultColor = getResultColor(item.result);
      const resultIcon = getResultIcon(item.result);
      const typeIcon = getTypeIcon(item.type);
      const resultLabel = getResultLabel(item.result);
      const truncatedContent = truncateContent(item.content, item.type);

      return (
        <Animated.View
          entering={FadeInRight.delay(index * 50).duration(400)}
          layout={Layout.springify()}
          style={[
            styles.itemContainer,
            {
              backgroundColor: colors.background,
              borderColor: withAlpha(colors.icon, 0.1),
            },
          ]}
        >
          {/* Основная интерактивная область – долгое нажатие для удаления */}
          <TouchableOpacity
            activeOpacity={0.7}
            onLongPress={() => handleDeleteItem(item.id)}
            style={styles.itemContent}
            accessibilityLabel={`${item.type === 'text' ? 'Мәтін' : 'Сілтеме'} тексеру нәтижесі`}
            accessibilityHint="Жазбаны өшіру үшін басып тұрыңыз"
          >
            <View style={styles.itemLeft}>
              <View
                style={[
                  styles.typeBadge,
                  { backgroundColor: withAlpha(accentColor, 0.1) },
                ]}
              >
                <MaterialIcons name={typeIcon} size={18} color={accentColor} />
              </View>
              <View style={styles.itemInfo}>
                <View style={styles.itemHeader}>
                  <Text
                    style={[styles.itemContentText, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {truncatedContent}
                  </Text>
                  <View
                    style={[
                      styles.resultBadge,
                      { backgroundColor: withAlpha(resultColor, 0.15) },
                    ]}
                  >
                    <MaterialIcons name={resultIcon} size={14} color={resultColor} />
                    <Text style={[styles.resultText, { color: resultColor }]}>
                      {resultLabel}
                    </Text>
                  </View>
                </View>
                {item.domain && (
                  <Text style={[styles.itemDomain, { color: colors.icon }]}>
                    {item.domain}
                  </Text>
                )}
                <Text
                  style={[styles.itemMessage, { color: colors.icon }]}
                  numberOfLines={1}
                >
                  {item.message}
                </Text>
                <Text style={[styles.itemDate, { color: colors.icon }]}>
                  {formatDate(item.timestamp)}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
          {/* Кнопка быстрого удаления – отдельно от основной зоны */}
          <TouchableOpacity
            onPress={() => handleDeleteItem(item.id)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.deleteButton}
            accessibilityLabel="Жазбаны өшіру"
            accessibilityRole="button"
          >
            <MaterialIcons name="close" size={20} color={colors.icon} />
          </TouchableOpacity>
        </Animated.View>
      );
    },
    [
      colors,
      accentColor,
      handleDeleteItem,
      getResultColor,
      getResultIcon,
      getTypeIcon,
      getResultLabel,
      truncateContent,
      formatDate,
    ]
  );

  // ========== Пустое состояние ==========
  const ListEmptyComponent = useMemo(
    () => (
      <View style={styles.emptyContainer}>
        <MaterialIcons
          name="history"
          size={64}
          color={withAlpha(colors.icon, 0.3)}
        />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          Әзірге тексерулер жоқ
        </Text>
        <Text style={[styles.emptyText, { color: colors.icon }]}>
          Мәтін немесе сілтеме тексеріңіз, нәтижелер осында сақталады
        </Text>
      </View>
    ),
    [colors]
  );

  // ========== Разделитель ==========
  const ItemSeparatorComponent = useCallback(
    () => <View style={{ height: 12 }} />,
    []
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <LinearGradient
        colors={
          scheme === 'dark'
            ? ['#1A2A3A', colors.background]
            : ['#E3F2FD', colors.background]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.8 }}
        style={styles.headerGradient}
      >
        <Animated.View entering={FadeInDown.duration(600).springify()}>
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: withAlpha(accentColor, 0.12) },
            ]}
          >
            <MaterialIcons name="history" size={44} color={accentColor} />
          </View>
        </Animated.View>

        <Animated.Text
          entering={FadeInDown.delay(100).duration(600)}
          style={[styles.title, { color: colors.text, fontFamily: Fonts.rounded }]}
        >
          Тексеру тарихы
        </Animated.Text>

        <Animated.Text
          entering={FadeInDown.delay(200).duration(600)}
          style={[styles.subtitle, { color: colors.icon }]}
        >
          Барлық тексерулер нәтижелері сақталады
        </Animated.Text>
      </LinearGradient>

      {/* Статистика и кнопка очистки */}
      <View
        style={[
          styles.statsBar,
          { borderColor: withAlpha(colors.icon, 0.1) },
        ]}
      >
        <View style={styles.stat} accessibilityLabel="Жалпы тексерулер саны">
          <Text style={[styles.statNumber, { color: colors.text }]}>
            {history.length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.icon }]}>
            тексеру
          </Text>
        </View>
        {history.length > 0 && (
          <TouchableOpacity
            onPress={handleClearAll}
            style={styles.clearAll}
            accessibilityLabel="Барлық тарихты тазалау"
            accessibilityRole="button"
          >
            <MaterialIcons name="delete-sweep" size={20} color={colors.icon} />
            <Text style={[styles.clearAllText, { color: colors.icon }]}>
              Тазалау
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={history}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={accentColor} // используем фиксированный акцентный цвет
          />
        }
        ListEmptyComponent={ListEmptyComponent}
        ItemSeparatorComponent={ItemSeparatorComponent}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={true}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerGradient: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    alignItems: 'center',
  },
  iconBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    marginRight: 6,
  },
  statLabel: {
    fontSize: 14,
  },
  clearAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  clearAllText: {
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  itemContainer: {
    borderRadius: 20,
    borderWidth: 0.5,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  itemLeft: {
    flexDirection: 'row',
    flex: 1,
    gap: 12,
  },
  typeBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    flexWrap: 'wrap',
    gap: 8,
  },
  itemContentText: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 16,
    gap: 4,
  },
  resultText: {
    fontSize: 11,
    fontWeight: '600',
  },
  itemDomain: {
    fontSize: 13,
    marginBottom: 2,
  },
  itemMessage: {
    fontSize: 13,
    marginBottom: 4,
  },
  itemDate: {
    fontSize: 11,
  },
  deleteButton: {
    padding: 4,
    marginLeft: 8,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    marginTop: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});