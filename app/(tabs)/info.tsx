import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  Layout,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Утилита для прозрачности (worklet-safe)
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

// Тип для секции аккордеона
interface AccordionSection {
  id: string;
  title: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  content: string[];
  color: string;
}

export default function InfoScreen() {
  const { width: screenWidth } = useWindowDimensions(); // реактивная ширина
  const scheme = useColorScheme();
  const colors = Colors[scheme ?? 'light'];
  const accentColor = '#0a7ea4';

  // Состояние аккордеона
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleSection = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => alert('Сілтемені ашу мүмкін емес'));
  };

  // ==================== ДАННЫЕ ====================
  const sections: AccordionSection[] = [
    {
      id: 'bullying',
      title: 'Кибербуллинг дегеніміз не?',
      icon: 'gpp-bad',
      color: '#FF3B30',
      content: [
        'Кибербуллинг – бұл интернеттегі қорлау, қорқыту, мазақтау, жеке ақпаратты тарату.',
        'Мысалдары: зиянды хабарламалар, өсек тарату, бөгде адамның атынан жалған аккаунт ашу.',
        'Қазақстанда әрбір 3-ші бала кибербуллингке ұшыраған (ЮНИСЕФ, 2023).',
        'Есіңізде болсын: сіз жалғыз емессіз, көмек сұрауға болады!',
      ],
    },
    {
      id: 'signs',
      title: 'Қалай тануға болады?',
      icon: 'psychology',
      color: '#FF9500',
      content: [
        '• Досыңыз әлеуметтік желілерде сирек көрінеді немесе мүлдем кетіп қалды',
        '• Қатты ренжіген, ашулы немесе уайымды хабарламалар алады',
        '• Өзі туралы жағымсыз посттар, фотосуреттер пайда болады',
        '• Құпия сөздерін жиі өзгертеді, телефонды жасырады',
        '• Мектептегі үлгерімі төмендейді, ұйқысы бұзылады',
      ],
    },
    {
      id: 'victim',
      title: 'Құрбан болсаңыз не істеу керек?',
      icon: 'help',
      color: '#34C759',
      content: [
        '1. Ешқашан жауап бермеңіз – бұл шабуылдаушыны ынталандырады.',
        '2. Скриншот жасап, дәлелдерді сақтаңыз.',
        '3. Қорлаушыны блоктаңыз және шағымданыңыз (Facebook, Instagram, TikTok).',
        '4. Сенетін адамға айтыңыз: ата-ана, мұғалім, психолог.',
        '5. Балалар сенім телефонына хабарласыңыз: 111 (ҚР) немесе 116111.',
      ],
    },
    {
      id: 'witness',
      title: 'Куә болсаңыз не істеу керек?',
      icon: 'visibility',
      color: '#5856D6',
      content: [
        '• Үндемей қалмаңыз – қолдау көрсетіңіз, жәбірленушіге жақын екеніңізді білдіріңіз.',
        '• Зиянды хабарламаларды таратпаңыз, керісінше, шағымданыңыз.',
        '• Ересектерге хабарлаңыз: мұғалім, ата-ана, сенім телефоны.',
        '• Кибербуллинг – әзіл емес, оның салдары ауыр болуы мүмкін.',
      ],
    },
    {
      id: 'privacy',
      title: 'Жеке деректерді қорғау',
      icon: 'lock',
      color: '#007AFF',
      content: [
        '✔️ Құпия сөздеріңізді ешкімге айтпаңыз (тіпті ең жақын досыңызға да).',
        '✔️ Әр сайтқа әртүрлі, күрделі құпия сөз ойлап табыңыз.',
        '✔️ Екі факторлы аутентификацияны қосыңыз.',
        '✔️ Мекен-жайыңызды, телефоныңызды, мектебіңізді ашық жазбаңыз.',
        '✔️ Жеке фотосуреттерді бөтендерге жібермеңіз.',
      ],
    },
    {
      id: 'parents',
      title: 'Ата-аналарға кеңес',
      icon: 'family-restroom',
      color: '#AF52DE',
      content: [
        '• Балаңызбен сенімді қарым-қатынас орнатыңыз, интернеттегі қауіптер туралы ашық сөйлесіңіз.',
        '• Баланың цифрлық өміріне қызығыңыз, бірақ бақыламаңыз.',
        '• Бірге фильтрлер мен қауіпсіздік баптауларын орнатыңыз.',
        '• Егер бала кибербуллингке ұшыраса, оны кінәламаңыз, қолдау көрсетіңіз.',
        '• Жағдайды мектеп әкімшілігіне, қажет болса полицияға хабарлаңыз.',
      ],
    },
    {
      id: 'links',
      title: 'Пайдалы сілтемелер',
      icon: 'link',
      color: accentColor,
      content: [
        '• Балалар құқықтары жөніндегі уәкіл – gov.kz',
        '• Кибербуллингке қарсы жедел желі – 111',
        '• Safe Internet League – safeinternet.kz',
        '• ЮНИСЕФ Қазақстан – unicef.org/kazakhstan',
      ],
    },
  ];

  const stats = [
    { label: 'Кибербуллингке ұшыраған', value: '33%', desc: 'қазақстандық балалар' },
    { label: 'Әлеуметтік желілерде', value: '80%', desc: 'зиянды контент таралады' },
    { label: 'Көмек сұрамайды', value: '50%', desc: 'құрбандардың жартысы' },
    { label: 'AI Filter дәлдігі', value: '97%', desc: 'қауіпті анықтау' },
  ];

  // ============ ВЫЧИСЛЕНИЕ ШИРИНЫ КАРТОЧКИ СТАТИСТИКИ ============
  // Родительский контейнер имеет отступы: marginHorizontal: 20, padding: 16
  // Ширина контейнера = screenWidth - 40; внутренняя ширина = screenWidth - 40 - 32 = screenWidth - 72
  // Зазор между карточками: 12px
  const statsContainerHorizontalMargin = 20;
  const statsContainerPadding = 16;
  const statsGap = 12;

  const statsCardWidth = useMemo(() => {
    const containerWidth = screenWidth - statsContainerHorizontalMargin * 2;
    const innerWidth = containerWidth - statsContainerPadding * 2;
    return (innerWidth - statsGap) / 2; // две колонки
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
        {/* Градиентный заголовок */}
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
          <Animated.View entering={FadeInUp.duration(600).springify()}>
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
            Қауіпсіз интернет
          </Animated.Text>

          <Animated.Text
            entering={FadeInUp.delay(200).duration(600)}
            style={[styles.subtitle, { color: colors.icon }]}
          >
            Кибербуллинг және зиянды контент туралы{'\n'}
            маңызды ақпарат
          </Animated.Text>
        </LinearGradient>

        {/* ============ СТАТИСТИКА – ИСПРАВЛЕННАЯ СЕТКА 2×2 ============ */}
        <Animated.View
          entering={FadeInDown.delay(300).duration(600)}
          style={[
            styles.statsGrid,
            {
              borderColor: withAlpha(colors.icon, 0.1),
              marginHorizontal: statsContainerHorizontalMargin,
              padding: statsContainerPadding,
            },
          ]}
        >
          {stats.map((stat, index) => (
            <View
              key={index}
              style={[
                styles.statCard,
                {
                  width: statsCardWidth,
                  marginBottom: index < stats.length - 2 ? statsGap : 0, // после двух строк отступ не нужен
                },
              ]}
            >
              <Text style={[styles.statValue, { color: accentColor }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: colors.text }]}>{stat.label}</Text>
              <Text style={[styles.statDesc, { color: colors.icon }]}>{stat.desc}</Text>
            </View>
          ))}
        </Animated.View>

        {/* Негізгі ұғымдар */}
        <Animated.View entering={FadeInDown.delay(400).duration(600)}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            <MaterialIcons name="menu-book" size={22} color={accentColor} /> Негізгі ақпарат
          </Text>
        </Animated.View>

        {/* Аккордеон */}
        {sections.map((section, idx) => (
          <Animated.View
            key={section.id}
            entering={FadeInDown.delay(400 + idx * 50).duration(500)}
            layout={Layout.springify()}
            style={[
              styles.sectionCard,
              {
                backgroundColor: colors.background,
                borderColor: withAlpha(section.color, 0.3),
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => toggleSection(section.id)}
              style={styles.sectionHeader}
              accessibilityLabel={section.title}
              accessibilityRole="button"
              accessibilityState={{ expanded: expandedId === section.id }}
            >
              <View style={styles.sectionTitleContainer}>
                <View
                  style={[
                    styles.sectionIcon,
                    { backgroundColor: withAlpha(section.color, 0.12) },
                  ]}
                >
                  <MaterialIcons name={section.icon} size={24} color={section.color} />
                </View>
                <Text style={[styles.sectionHeaderTitle, { color: colors.text }]}>
                  {section.title}
                </Text>
              </View>
              <MaterialIcons
                name={expandedId === section.id ? 'expand-less' : 'expand-more'}
                size={24}
                color={colors.icon}
              />
            </TouchableOpacity>

            {expandedId === section.id && (
              <Animated.View
                entering={FadeInDown.duration(300)}
                style={styles.sectionContent}
              >
                {section.content.map((paragraph, i) => (
                  <View key={i} style={styles.paragraphRow}>
                    <Text style={[styles.bullet, { color: section.color }]}>•</Text>
                    <Text style={[styles.paragraph, { color: colors.icon }]}>
                      {paragraph}
                    </Text>
                  </View>
                ))}
                {section.id === 'links' && (
                  <TouchableOpacity
                    style={[styles.moreButton, { borderColor: accentColor }]}
                    onPress={() => openLink('https://www.gov.kz')}
                    accessibilityLabel="Қосымша ақпарат"
                  >
                    <Text style={[styles.moreButtonText, { color: accentColor }]}>
                      Қосымша ақпарат
                    </Text>
                    <MaterialIcons name="open-in-new" size={16} color={accentColor} />
                  </TouchableOpacity>
                )}
              </Animated.View>
            )}
          </Animated.View>
        ))}

        {/* Блок сенім телефондары */}
        <Animated.View
          entering={FadeInDown.delay(800).duration(600)}
          style={[
            styles.helpBox,
            {
              backgroundColor: withAlpha('#0a7ea4', 0.1),
              borderColor: withAlpha('#0a7ea4', 0.3),
            },
          ]}
        >
          <View style={styles.helpHeader}>
            <MaterialIcons name="phone-in-talk" size={28} color="#0a7ea4" />
            <Text style={[styles.helpTitle, { color: colors.text }]}>Көмек керек пе?</Text>
          </View>
          <View style={styles.helpRow}>
            <MaterialIcons name="phone" size={20} color="#0a7ea4" />
            <Text style={[styles.helpText, { color: colors.text }]}>111</Text>
            <Text style={[styles.helpDesc, { color: colors.icon }]}>
              – Балалар сенім телефоны
            </Text>
          </View>
          <View style={styles.helpRow}>
            <MaterialIcons name="phone" size={20} color="#0a7ea4" />
            <Text style={[styles.helpText, { color: colors.text }]}>116111</Text>
            <Text style={[styles.helpDesc, { color: colors.icon }]}>
              – Психологиялық көмек
            </Text>
          </View>
          <View style={styles.helpRow}>
            <MaterialIcons name="web" size={20} color="#0a7ea4" />
            <Text
              style={[styles.helpLink, { color: '#0a7ea4' }]}
              onPress={() => openLink('https://redcrescent.kz/ru/usluga/psihologicheskaya-pomoshch')}
              accessibilityRole="link"
            >
              redcrescent.kz
            </Text>
          </View>
        </Animated.View>

        {/* Біз туралы */}
        <View style={[styles.aboutBox, { borderColor: withAlpha(colors.icon, 0.2) }]}>
          <Text style={[styles.aboutTitle, { color: colors.text }]}>
            CyberSafe AI-Filter
          </Text>
          <Text style={[styles.aboutText, { color: colors.icon }]}>
            Бұл қосымша мектеп оқушыларын интернеттегі зиянды контент пен кибербуллингтен
            қорғауға арналған. Нейрожелілік сүзгі мәтіндер мен сілтемелерді талдап,
            қауіп деңгейін анықтайды. Барлық тексерулер тарихта сақталады.
          </Text>
          <Text style={[styles.version, { color: colors.icon }]}>Версия 1.0.0</Text>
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
    paddingBottom: 30,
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
  // ========== СТАТИСТИКА (обновлённые стили) ==========
  statsGrid: {
    borderRadius: 24,
    borderWidth: 0.5,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    // marginHorizontal и padding заданы инлайн для корректного расчёта ширины
  },
  statCard: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
  statDesc: {
    fontSize: 12,
    marginTop: 2,
    textAlign: 'center',
  },
  // ====================================================
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 24,
    marginBottom: 16,
    marginLeft: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 20,
    borderWidth: 0.8,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sectionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sectionHeaderTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  paragraphRow: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingRight: 8,
  },
  bullet: {
    fontSize: 16,
    marginRight: 8,
    lineHeight: 20,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 30,
    borderWidth: 0.8,
    alignSelf: 'flex-start',
    gap: 6,
  },
  moreButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  helpBox: {
    marginHorizontal: 16,
    marginTop: 20,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
  },
  helpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  helpTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  helpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  helpText: {
    fontSize: 16,
    fontWeight: '600',
  },
  helpDesc: {
    fontSize: 14,
  },
  helpLink: {
    fontSize: 16,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  aboutBox: {
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 10,
    padding: 20,
    borderRadius: 20,
    borderWidth: 0.5,
  },
  aboutTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  aboutText: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  version: {
    fontSize: 12,
    textAlign: 'right',
  },
});