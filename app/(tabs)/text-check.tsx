import { Colors, Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { analyzeText } from '@/services/geminiService';
import { saveCheck } from '@/services/historyService';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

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

// ========== Типы результата (включая ошибку) ==========
type ThreatLevel = 'safe' | 'suspicious' | 'dangerous' | 'error' | null;

export default function TextCheckScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme ?? 'light'];
  const accentColor = '#0a7ea4';

  // Состояния
  const [text, setText] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<ThreatLevel>(null);
  const [resultMessage, setResultMessage] = useState('');

  // Анимация кнопки
  const buttonScale = useSharedValue(1);
  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handlePressIn = () => {
    buttonScale.value = withSpring(0.96);
  };
  const handlePressOut = () => {
    buttonScale.value = withSpring(1);
  };

  // ========== Анализ текста ==========
  const analyzeTextWithAI = async () => {
    if (!text.trim()) {
      alert('Мәтінді енгізіңіз');
      return;
    }

    setIsChecking(true);
    setResult(null);

    try {
      const analysis = await analyzeText(text);
      setResult(analysis.level);
      setResultMessage(analysis.message);

      // Сохраняем в историю
      await saveCheck({
        type: 'text',
        content: text,
        result: analysis.level,
        message: analysis.message,
      });
    } catch (error) {
      console.error('❌ Ошибка анализа текста:', error);
      setResult('error');
      setResultMessage('Қате орын алды. Қайталап көріңіз.');
    } finally {
      setIsChecking(false);
    }
  };

  // Очистка
  const clearText = () => {
    setText('');
    setResult(null);
    setResultMessage('');
  };

  // ========== Цвета и иконки для разных уровней ==========
  const getResultColors = (level: ThreatLevel) => {
    switch (level) {
      case 'safe':
        return {
          bg: withAlpha('#34C759', 0.12),
          border: withAlpha('#34C759', 0.3),
          icon: '#34C759',
          text: colors.text,
        };
      case 'suspicious':
        return {
          bg: withAlpha('#FF9500', 0.12),
          border: withAlpha('#FF9500', 0.3),
          icon: '#FF9500',
          text: colors.text,
        };
      case 'dangerous':
        return {
          bg: withAlpha('#FF3B30', 0.12),
          border: withAlpha('#FF3B30', 0.3),
          icon: '#FF3B30',
          text: colors.text,
        };
      case 'error':
        return {
          bg: withAlpha('#8E8E93', 0.12),
          border: withAlpha('#8E8E93', 0.3),
          icon: '#8E8E93',
          text: colors.text,
        };
      default:
        return {
          bg: colors.background,
          border: colors.icon,
          icon: colors.icon,
          text: colors.text,
        };
    }
  };

  const getResultIcon = (level: ThreatLevel) => {
    switch (level) {
      case 'safe':
        return 'checkmark-circle';
      case 'suspicious':
        return 'warning';
      case 'dangerous':
        return 'error';
      case 'error':
        return 'error-outline';
      default:
        return 'help';
    }
  };

  const getResultTitle = (level: ThreatLevel) => {
    switch (level) {
      case 'safe':
        return 'Қауіпсіз';
      case 'suspicious':
        return 'Күмәнді';
      case 'dangerous':
        return 'Қауіпті';
      case 'error':
        return 'Қате';
      default:
        return '';
    }
  };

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
        {/* Заголовок с градиентом */}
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
              <MaterialIcons name="text-fields" size={44} color={accentColor} />
            </View>
          </Animated.View>

          <Animated.Text
            entering={FadeInUp.delay(100).duration(600)}
            style={[styles.title, { color: colors.text, fontFamily: Fonts.rounded }]}
          >
            Мәтінді тексеру
          </Animated.Text>

          <Animated.Text
            entering={FadeInUp.delay(200).duration(600)}
            style={[styles.subtitle, { color: colors.icon }]}
          >
            Кез келген мәтінді AI көмегімен талдап,{'\n'}
            зиянды контент пен кибербуллингті анықтаңыз
          </Animated.Text>
        </LinearGradient>

        {/* Поле ввода текста */}
        <Animated.View
          entering={FadeInDown.delay(300).duration(600)}
          style={[
            styles.inputCard,
            {
              backgroundColor: colors.background,
              borderColor: withAlpha(colors.icon, 0.05), // исправлено
            },
          ]}
        >
          <View style={styles.inputLabel}>
            <MaterialIcons name="edit" size={18} color={colors.icon} />
            <Text style={[styles.inputLabelText, { color: colors.icon }]}>
              Мәтінді енгізіңіз
            </Text>
          </View>

          <TextInput
            style={[
              styles.textInput,
              {
                color: colors.text,
                borderColor: withAlpha(colors.icon, 0.2),
                backgroundColor: scheme === 'dark' ? '#1C1C1E' : '#F9F9FB',
              },
            ]}
            placeholder="Мәтінді осында жазыңыз..."
            placeholderTextColor={withAlpha(colors.icon, 0.5)}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            value={text}
            onChangeText={setText}
            accessibilityLabel="Мәтін енгізу өрісі"
            accessibilityHint="Тексеруге арналған мәтінді енгізіңіз"
          />

          {/* Кнопки управления */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.clearButton,
                { borderColor: withAlpha(colors.icon, 0.3) },
                !text && !result && styles.clearButtonDisabled,
              ]}
              onPress={clearText}
              disabled={!text && !result}
              accessibilityLabel="Тазалау"
              accessibilityRole="button"
              accessibilityState={{ disabled: !text && !result }}
            >
              <MaterialIcons name="close" size={18} color={colors.icon} />
              <Text style={[styles.clearButtonText, { color: colors.icon }]}>
                Тазалау
              </Text>
            </TouchableOpacity>

            <Animated.View style={animatedButtonStyle}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                onPress={analyzeTextWithAI}
                disabled={isChecking}
                style={[
                  styles.checkButton,
                  { backgroundColor: accentColor },
                  isChecking && { opacity: 0.7 },
                ]}
                accessibilityLabel="Тексеру"
                accessibilityRole="button"
                accessibilityState={{ disabled: isChecking }}
              >
                {isChecking ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Text style={[styles.checkButtonText, { color: '#fff' }]}>
                      Тексеру
                    </Text>
                    <MaterialIcons name="search" size={20} color="#fff" />
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>
        </Animated.View>

        {/* Результат анализа */}
        {result && (
          <Animated.View
            entering={FadeInDown.delay(100).duration(600)}
            style={[
              styles.resultCard,
              {
                backgroundColor: getResultColors(result).bg,
                borderColor: getResultColors(result).border,
              },
            ]}
          >
            <View
              style={[
                styles.resultIcon,
                { backgroundColor: withAlpha(getResultColors(result).icon, 0.15) },
              ]}
            >
              <MaterialIcons
                name={getResultIcon(result)}
                size={36}
                color={getResultColors(result).icon}
              />
            </View>

            <View style={styles.resultContent}>
              <Text style={[styles.resultTitle, { color: colors.text }]}>
                {getResultTitle(result)}
              </Text>
              <Text style={[styles.resultMessage, { color: colors.icon }]}>
                {resultMessage}
              </Text>
            </View>
          </Animated.View>
        )}

        {/* Информационный блок */}
        <Animated.View
          entering={FadeInDown.delay(400).duration(600)}
          style={[styles.infoBlock, { borderColor: withAlpha(colors.icon, 0.1) }]}
        >
          <Text style={[styles.infoTitle, { color: colors.text }]}>
            Қалай жұмыс істейді?
          </Text>
          <View style={styles.infoRow}>
            <MaterialIcons name="psychology" size={20} color={accentColor} />
            <Text style={[styles.infoText, { color: colors.icon }]}>
              Нейрожелі мәтіндегі қорлау, зорлық-зомбылық, суицидтік белгілерді анықтайды
            </Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialIcons name="gpp-good" size={20} color={accentColor} />
            <Text style={[styles.infoText, { color: colors.icon }]}>
              97% дәлдікпен қауіп деңгейін бағалайды
            </Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialIcons name="history" size={20} color={accentColor} />
            <Text style={[styles.infoText, { color: colors.icon }]}>
              Нәтижелер «Тарих» бөлімінде сақталады
            </Text>
          </View>
        </Animated.View>

        {/* Примеры текста */}
        <View style={styles.examples}>
          <Text style={[styles.examplesTitle, { color: colors.text }]}>
            Тексеруге болатын мысалдар:
          </Text>
          <View style={styles.exampleChips}>
            {[
              'Сәлем! Қалың қалай?',
              'Сен ештеңеге жарамайсың',
              'Өзіңе қол жұмсау туралы ойлар',
            ].map((item, idx) => (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.chip,
                  {
                    backgroundColor: withAlpha(accentColor, 0.08),
                    borderColor: withAlpha(accentColor, 0.2),
                  },
                ]}
                onPress={() => setText(item)}
                accessibilityLabel={`Мысал: ${item}`}
                accessibilityRole="button"
              >
                <Text style={[styles.chipText, { color: colors.text }]}>
                  {item.length > 20 ? item.slice(0, 20) + '…' : item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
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
  inputCard: {
    marginHorizontal: 20,
    marginTop: -20,
    padding: 20,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 0.5,
  },
  inputLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  inputLabelText: {
    fontSize: 15,
    fontWeight: '500',
  },
  textInput: {
    borderWidth: 0.5,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 30,
    borderWidth: 0.5,
    gap: 6,
  },
  clearButtonDisabled: {
    opacity: 0.5,
  },
  clearButtonText: {
    fontSize: 14,
  },
  checkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  checkButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  resultCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  resultIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultContent: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  resultMessage: {
    fontSize: 14,
    lineHeight: 20,
  },
  infoBlock: {
    marginHorizontal: 20,
    marginTop: 24,
    padding: 20,
    borderRadius: 20,
    borderWidth: 0.5,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  examples: {
    marginHorizontal: 20,
    marginTop: 20,
  },
  examplesTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  exampleChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 30,
    borderWidth: 0.5,
  },
  chipText: {
    fontSize: 13,
  },
});