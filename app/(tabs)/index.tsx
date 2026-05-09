import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Утилита для добавления прозрачности к hex-цвету (worklet-safe)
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

export default function HomeScreen() {
  const { width: screenWidth } = useWindowDimensions(); // адаптивная ширина
  const scheme = useColorScheme();
  const colors = Colors[scheme ?? 'light'];

  const accentColor = '#0a7ea4';
  const buttonBg = accentColor;
  const buttonTextColor = '#fff';

  // ============ АНИМАЦИЯ КАРТОЧЕК (исправлено: хуки на верхнем уровне) ============
  const cardScale1 = useSharedValue(1);
  const cardScale2 = useSharedValue(1);
  const cardScale3 = useSharedValue(1);

  const animatedCard1Style = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale1.value }],
  }));
  const animatedCard2Style = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale2.value }],
  }));
  const animatedCard3Style = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale3.value }],
  }));

  const handlePressIn = (scale: Animated.SharedValue<number>) => {
    scale.value = withSpring(0.96);
  };
  const handlePressOut = (scale: Animated.SharedValue<number>) => {
    scale.value = withSpring(1);
  };

  const navigateTo = (screen: 'text-check' | 'link-check' | 'history') => {
    router.push(`/(tabs)/${screen}`);
  };

  // ============ АДАПТИВНАЯ ШИРИНА ДЛЯ КАРТОЧЕК ПРЕИМУЩЕСТВ ============
  // Отступы: paddingHorizontal: 16, между карточками space-between
  const featureItemWidth = useMemo(() => {
    const horizontalPadding = 32; // 16 слева + 16 справа
    const totalGap = 16; // примерный зазор между тремя карточками (space-between)
    return (screenWidth - horizontalPadding - totalGap) / 3;
  }, [screenWidth]);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero секция с градиентом */}
        <LinearGradient
          colors={
            scheme === 'dark'
              ? ['#1A2A3A', colors.background]
              : ['#E3F2FD', colors.background]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 0.8 }}
          style={styles.heroGradient}
        >
          <Animated.View
            entering={FadeInUp.duration(600).springify()}
            style={styles.logoContainer}
          >
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: withAlpha(accentColor, 0.12) },
              ]}
            >
              <MaterialIcons name="security" size={44} color={accentColor} />
            </View>
          </Animated.View>

          <Animated.Text
            entering={FadeInUp.delay(100).duration(600)}
            style={[styles.title, { color: colors.text, fontFamily: Fonts.rounded }]}
          >
            CyberSafe AI Filter
          </Animated.Text>

          <Animated.Text
            entering={FadeInUp.delay(200).duration(600)}
            style={[styles.subtitle, { color: colors.icon }]}
          >
            Интернеттегі зиянды контент пен кибербуллингтен{'\n'}
            қорғайтын нейрожелілік сүзгі
          </Animated.Text>

          {/* Кнопка быстрого старта */}
          <Animated.View entering={FadeInUp.delay(300).duration(600)}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => navigateTo('text-check')}
              style={[styles.primaryButton, { backgroundColor: buttonBg }]}
              accessibilityLabel="Тексеруді бастау"
              accessibilityRole="button"
            >
              <Text style={[styles.primaryButtonText, { color: buttonTextColor, fontFamily: Fonts.sans }]}>
                Тексеруді бастау
              </Text>
              <MaterialIcons name="arrow-forward" size={20} color={buttonTextColor} />
            </TouchableOpacity>
          </Animated.View>
        </LinearGradient>

        {/* Информационный блок о проблеме */}
        <Animated.View
          entering={FadeInDown.delay(400).duration(600)}
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.background,
              borderColor: withAlpha(colors.icon, 0.1),
            },
          ]}
        >
          <Text style={[styles.infoTitle, { color: colors.text }]}>
            Неге бізге бұл қажет?
          </Text>
          <Text style={[styles.infoDescription, { color: colors.icon }]}>
            • Қазақстанда әрбір 3-ші бала интернетте кибербуллингке ұшырайды{'\n'}
            • 80% зиянды контент әлеуметтік желілерде таралады{'\n'}
            • AI-фильтр 97% дәлдікпен қауіпті анықтайды
          </Text>
        </Animated.View>

        {/* Преимущества / Как работает */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontFamily: Fonts.sans },
          ]}
        >
          Қалай жұмыс істейді?
        </Text>

        <View style={styles.featuresGrid}>
          {[
            {
              icon: 'psychology',
              title: 'Нейрожелі',
              desc: 'Мәтін мен сілтемелерді терең талдау',
            },
            {
              icon: 'gpp-good',
              title: '24/7 Қорғаныс',
              desc: 'Кез келген уақытта қауіпті контентті анықтайды',
            },
            {
              icon: 'history-edu',
              title: 'Білім беру',
              desc: 'Қауіпсіз интернет туралы кеңестер',
            },
          ].map((item, index) => (
            <View
              key={index}
              style={[
                styles.featureItem,
                {
                  width: featureItemWidth,
                  borderColor: withAlpha(colors.icon, 0.1),
                },
              ]}
            >
              <View
                style={[
                  styles.featureIcon,
                  { backgroundColor: withAlpha(accentColor, 0.1) },
                ]}
              >
                <MaterialIcons name={item.icon} size={28} color={accentColor} />
              </View>
              <Text style={[styles.featureTitle, { color: colors.text }]}>
                {item.title}
              </Text>
              <Text style={[styles.featureDesc, { color: colors.icon }]}>
                {item.desc}
              </Text>
            </View>
          ))}
        </View>

        {/* Карточки функций */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontFamily: Fonts.sans },
          ]}
        >
          Негізгі мүмкіндіктер
        </Text>

        <View style={styles.cardsGrid}>
          {/* Карточка проверки текста */}
          <Animated.View style={[styles.cardWrapper, animatedCard1Style]}>
            <TouchableOpacity
              activeOpacity={1}
              onPressIn={() => handlePressIn(cardScale1)}
              onPressOut={() => handlePressOut(cardScale1)}
              onPress={() => navigateTo('text-check')}
              style={[
                styles.card,
                {
                  backgroundColor: colors.background,
                  borderColor: withAlpha(colors.icon, 0.1),
                },
              ]}
              accessibilityLabel="Мәтінді тексеру"
              accessibilityRole="button"
              accessibilityHint="Хаттамалар, жазбалар, кез келген мәтінді талдау"
            >
              <View
                style={[
                  styles.cardIcon,
                  { backgroundColor: withAlpha(accentColor, 0.1) },
                ]}
              >
                <MaterialIcons name="text-fields" size={32} color={accentColor} />
              </View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Мәтінді тексеру
              </Text>
              <Text style={[styles.cardDesc, { color: colors.icon }]}>
                Хаттамалар, жазбалар, кез келген мәтінді талдау
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Карточка проверки ссылки */}
          <Animated.View style={[styles.cardWrapper, animatedCard2Style]}>
            <TouchableOpacity
              activeOpacity={1}
              onPressIn={() => handlePressIn(cardScale2)}
              onPressOut={() => handlePressOut(cardScale2)}
              onPress={() => navigateTo('link-check')}
              style={[
                styles.card,
                {
                  backgroundColor: colors.background,
                  borderColor: withAlpha(colors.icon, 0.1),
                },
              ]}
              accessibilityLabel="Сілтемені тексеру"
              accessibilityRole="button"
              accessibilityHint="Фишинг, зиянды сайттар, жалған сілтемелер"
            >
              <View
                style={[
                  styles.cardIcon,
                  { backgroundColor: withAlpha(accentColor, 0.1) },
                ]}
              >
                <MaterialIcons name="link" size={32} color={accentColor} />
              </View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Сілтемені тексеру
              </Text>
              <Text style={[styles.cardDesc, { color: colors.icon }]}>
                Фишинг, зиянды сайттар, жалған сілтемелер
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Карточка истории */}
          <Animated.View style={[styles.cardWrapper, animatedCard3Style]}>
            <TouchableOpacity
              activeOpacity={1}
              onPressIn={() => handlePressIn(cardScale3)}
              onPressOut={() => handlePressOut(cardScale3)}
              onPress={() => navigateTo('history')}
              style={[
                styles.card,
                {
                  backgroundColor: colors.background,
                  borderColor: withAlpha(colors.icon, 0.1),
                },
              ]}
              accessibilityLabel="Тексеру тарихы"
              accessibilityRole="button"
              accessibilityHint="Барлық тексерулер нәтижелері сақталады"
            >
              <View
                style={[
                  styles.cardIcon,
                  { backgroundColor: withAlpha(accentColor, 0.1) },
                ]}
              >
                <MaterialIcons name="history" size={32} color={accentColor} />
              </View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Тексеру тарихы
              </Text>
              <Text style={[styles.cardDesc, { color: colors.icon }]}>
                Барлық тексерулер нәтижелері сақталады
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* AI-статус */}
        <Animated.View
          entering={FadeInDown.delay(600).duration(600)}
          style={[
            styles.aiStatus,
            {
              backgroundColor: withAlpha(accentColor, 0.05),
              borderColor: withAlpha(accentColor, 0.2),
            },
          ]}
        >
          <MaterialIcons name="auto-awesome" size={22} color={accentColor} />
          <Text style={[styles.aiStatusText, { color: colors.text }]}>
            Нейрожелі белсенді – 24/7 қорғаныс
          </Text>
        </Animated.View>

        {/* Подробное объяснение */}
        <View
          style={[
            styles.detailedInfo,
            { borderColor: withAlpha(colors.icon, 0.1) },
          ]}
        >
          <Text style={[styles.detailedTitle, { color: colors.text }]}>
            CyberSafe AI-Filter дегеніміз не?
          </Text>
          <Text style={[styles.detailedText, { color: colors.icon }]}>
            Бұл – мектеп оқушыларын интернеттегі зиянды контент пен кибербуллингтен
            қорғайтын интеллектуалды жүйе. Жасанды интеллект көмегімен мәтіндер мен
            сілтемелерді талдап, қауіп деңгейін анықтайды. Қосымша тексеру тарихын
            сақтап, ата-аналар мен мұғалімдерге есеп беруге мүмкіндік береді.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  heroGradient: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 40,
    gap: 8,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  infoCard: {
    marginHorizontal: 20,
    marginTop: -20,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 0.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  infoDescription: {
    fontSize: 14,
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 28,
    marginBottom: 16,
    marginLeft: 20,
  },
  featuresGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  featureItem: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 0.5,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  featureDesc: {
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
  },
  cardsGrid: {
    paddingHorizontal: 16,
  },
  cardWrapper: {
    width: '100%',
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 0.5,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 2,
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  cardDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  aiStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 30,
    borderWidth: 1,
    gap: 8,
  },
  aiStatusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  detailedInfo: {
    marginHorizontal: 20,
    marginTop: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 0.5,
  },
  detailedTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  detailedText: {
    fontSize: 13,
    lineHeight: 20,
  },
});