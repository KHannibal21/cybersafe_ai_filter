import { Colors, Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { saveCheck } from '@/services/historyService';
import { checkUrl, SafeBrowsingResult } from '@/services/safeBrowsingService';
import { withAlpha } from '@/utils/colorUtils';
import {
  extractDomain,
  isShortUrl,
  isValidUrl,
  normalizeUrl,
  resolveFinalUrl,
  ResolveFinalUrlResult,
} from '@/utils/urlUtils';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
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

type ThreatLevel = 'safe' | 'suspicious' | 'dangerous' | 'error' | null;

export default function LinkCheckScreen() {
  const scheme = useColorScheme();
  const colorScheme = scheme ?? 'light'; // защита от null
  const colors = Colors[colorScheme];
  const accentColor = '#0a7ea4';

  const [url, setUrl] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [isResolving, setIsResolving] = useState(false);

  const [result, setResult] = useState<ThreatLevel>(null);
  const [resultMessage, setResultMessage] = useState('');
  const [domainInfo, setDomainInfo] = useState('');

  const [inputNormalized, setInputNormalized] = useState<string | null>(null);
  const [finalUrl, setFinalUrl] = useState<string | null>(null);
  const [finalStatus, setFinalStatus] = useState<number | null>(null);

  const buttonScale = useSharedValue(1);
  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handlePressIn = () => (buttonScale.value = withSpring(0.96));
  const handlePressOut = () => (buttonScale.value = withSpring(1));

  const busy = isChecking || isResolving;

  const clearUrl = () => {
    setUrl('');
    setResult(null);
    setResultMessage('');
    setDomainInfo('');
    setInputNormalized(null);
    setFinalUrl(null);
    setFinalStatus(null);
  };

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
        return 'check-circle';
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

  const renderDomainLine = useMemo(() => {
    if (!inputNormalized) return '';
    const inputDomain = extractDomain(inputNormalized) || 'Белгісіз домен';
    const finalDomain = finalUrl ? extractDomain(finalUrl) || 'Белгісіз домен' : null;

    if (!finalUrl || !finalDomain) return inputDomain;
    if (finalDomain === inputDomain) return inputDomain;

    return `${inputDomain} → ${finalDomain}`;
  }, [inputNormalized, finalUrl]);

  const analyzeLink = async () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      alert('Сілтемені енгізіңіз');
      return;
    }

    if (!isValidUrl(trimmedUrl)) {
      setResult('suspicious');
      setResultMessage('Жарамсыз URL мекенжайы. Толық сілтемені енгізіңіз.');
      setDomainInfo('Қате пішім');
      setInputNormalized(null);
      setFinalUrl(null);
      setFinalStatus(null);

      await saveCheck({
        type: 'link',
        content: trimmedUrl,
        result: 'suspicious',
        message: 'Жарамсыз URL мекенжайы',
        domain: 'Қате пішім',
      });
      return;
    }

    const normalized = normalizeUrl(trimmedUrl);
    if (!normalized) {
      setResult('suspicious');
      setResultMessage('URL нормализациясы мүмкін емес');
      setDomainInfo('Қате');
      setInputNormalized(null);
      setFinalUrl(null);
      setFinalStatus(null);
      return;
    }

    setIsChecking(true);
    setIsResolving(true);
    setResult(null);
    setResultMessage('Сілтемені ашып тексеру жүргізілуде...');
    setInputNormalized(normalized);
    setFinalUrl(null);
    setFinalStatus(null);

    // Предварительный домен
    const inputDomain = extractDomain(normalized) || 'Белгісіз домен';
    setDomainInfo(inputDomain);

    let resolved: ResolveFinalUrlResult | null = null;

    try {
      resolved = await resolveFinalUrl(normalized);
    } catch (e) {
      // resolveFinalUrl сам не выбрасывает исключения, но на всякий случай
      console.error('Unexpected error in resolveFinalUrl', e);
    } finally {
      setIsResolving(false);
    }

    // Если resolveFinalUrl вернул ошибку, используем normalized как fallback
    const resolvedFinal = resolved?.ok ? resolved.finalUrl : normalized;
    const resolvedStatus = resolved?.ok ? resolved.status ?? null : null;

    setFinalUrl(resolvedFinal);
    setFinalStatus(resolvedStatus);

    // Обновляем доменную информацию с учётом результата резолва
    const finalDomain = resolvedFinal ? extractDomain(resolvedFinal) || 'Белгісіз домен' : null;
    if (finalDomain && finalDomain !== inputDomain) {
      setDomainInfo(`${inputDomain} → ${finalDomain}`);
    } else {
      setDomainInfo(inputDomain);
    }

    // Доп. информация для пользователя о редиректах
    const wasShort = isShortUrl(normalized);
    const redirected = resolvedFinal !== normalized;
    const tooManyRedirects = resolved?.error === 'too_many_redirects';

    let analysis: SafeBrowsingResult;
    try {
      analysis = await checkUrl(resolvedFinal);
    } catch (e) {
      console.error('checkUrl error', e);
      analysis = {
        threat: false,
        message: 'Қауіпсіздік тексеруі қатемен аяқталды.',
        apiError: true,
        debug: { reason: 'unhandled_exception' },
      };
    }

    let level: ThreatLevel;
    let displayMessage = analysis.message;

    if (analysis.apiError) {
      level = 'error';
      displayMessage = 'Қауіпсіздік тексеруі қатемен аяқталды. Сілтеме әлі де қауіпті болуы мүмкін.';
    } else if (analysis.threat) {
      level = 'dangerous';
    } else {
      if (wasShort || redirected || tooManyRedirects) {
        level = 'suspicious';
        if (tooManyRedirects) {
          displayMessage = 'Тым көп редирект. Сілтеме қауіпсіздік тексеруінен өтті, бірақ сақ болыңыз.';
        } else if (redirected) {
          displayMessage = 'Сілтеме қайта бағыттайды. Финалдық мекенжай тексерілді және қауіпсіз.';
        } else {
          displayMessage = 'Сілтеме тексерілді және қауіпсіз.';
        }
      } else {
        level = 'safe';
      }
    }

    setResult(level);
    setResultMessage(displayMessage);

    // Сохраняем историю
    await saveCheck({
      type: 'link',
      content: normalized,
      expandedUrl: resolvedFinal && resolvedFinal !== normalized ? resolvedFinal : undefined,
      result: level,
      message: displayMessage,
      domain: inputDomain,
    });

    setIsChecking(false);
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <LinearGradient
            colors={colorScheme === 'dark' ? ['#1A2A3A', colors.background] : ['#E3F2FD', colors.background]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 0.8 }}
            style={styles.headerGradient}
          >
            <Animated.View entering={FadeInUp.duration(600).springify()}>
              <View style={[styles.iconBadge, { backgroundColor: withAlpha(accentColor, 0.12) }]}>
                <MaterialIcons name="link" size={44} color={accentColor} />
              </View>
            </Animated.View>

            <Animated.Text
              entering={FadeInUp.delay(100).duration(600)}
              style={[styles.title, { color: colors.text, fontFamily: Fonts.rounded }]}
            >
              Сілтемені тексеру
            </Animated.Text>

            <Animated.Text
              entering={FadeInUp.delay(200).duration(600)}
              style={[styles.subtitle, { color: colors.icon }]}
            >
              Сілтемені ашып,{'\n'}
              фишинг пен зиянды сайттардан сақтаныңыз
            </Animated.Text>
          </LinearGradient>

          <Animated.View
            entering={FadeInDown.delay(300).duration(600)}
            style={[styles.inputCard, { backgroundColor: colors.background }]}
          >
            <View style={styles.inputLabel}>
              <MaterialIcons name="link" size={18} color={colors.icon} />
              <Text style={[styles.inputLabelText, { color: colors.icon }]}>URL-мекенжайды енгізіңіз</Text>
            </View>

            <View
              style={[
                styles.urlInputContainer,
                {
                  borderColor: withAlpha(colors.icon, 0.2),
                  backgroundColor: colorScheme === 'dark' ? '#1C1C1E' : '#F9F9FB',
                },
              ]}
            >
              <TextInput
                style={[styles.urlInput, { color: colors.text }]}
                placeholder="https://example.com"
                placeholderTextColor={withAlpha(colors.icon, 0.5)}
                value={url}
                onChangeText={setUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                returnKeyType="done"
              />
            </View>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.clearButton, { borderColor: withAlpha(colors.icon, 0.3) }]}
                onPress={clearUrl}
                disabled={!url && !result}
              >
                <MaterialIcons name="close" size={18} color={colors.icon} />
                <Text style={[styles.clearButtonText, { color: colors.icon }]}>Тазалау</Text>
              </TouchableOpacity>

              <Animated.View style={animatedButtonStyle}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPressIn={handlePressIn}
                  onPressOut={handlePressOut}
                  onPress={analyzeLink}
                  disabled={busy}
                  style={[
                    styles.checkButton,
                    { backgroundColor: accentColor },
                    busy && { opacity: 0.7 },
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Text style={[styles.checkButtonText, { color: '#fff' }]}>Тексеру</Text>
                      <MaterialIcons name="search" size={20} color="#fff" />
                    </>
                  )}
                </TouchableOpacity>
              </Animated.View>
            </View>
          </Animated.View>

          {(result || isResolving) && (
            <Animated.View
              entering={FadeInDown.delay(100).duration(600)}
              style={[
                styles.resultCard,
                {
                  backgroundColor: result ? getResultColors(result).bg : withAlpha(colors.icon, 0.05),
                  borderColor: result ? getResultColors(result).border : withAlpha(colors.icon, 0.1),
                },
              ]}
            >
              <View
                style={[
                  styles.resultIcon,
                  {
                    backgroundColor: result
                      ? withAlpha(getResultColors(result).icon, 0.15)
                      : withAlpha(colors.icon, 0.1),
                  },
                ]}
              >
                {isResolving ? (
                  <ActivityIndicator size="large" color={accentColor} />
                ) : (
                  <MaterialIcons
                    name={getResultIcon(result)}
                    size={36}
                    color={result ? getResultColors(result).icon : colors.icon}
                  />
                )}
              </View>

              <View style={styles.resultContent}>
                {isResolving ? (
                  <Text style={[styles.resultMessage, { color: colors.icon }]}>
                    Сілтеме ашылуда және тексерілуде...
                  </Text>
                ) : (
                  result && (
                    <>
                      <Text style={[styles.resultTitle, { color: colors.text }]}>{getResultTitle(result)}</Text>

                      <Text style={[styles.resultDomain, { color: colors.icon }]} numberOfLines={2}>
                        {renderDomainLine || domainInfo}
                      </Text>

                      {finalUrl && inputNormalized && finalUrl !== inputNormalized ? (
                        <Text
                          style={[styles.resultExpanded, { color: withAlpha(colors.icon, 0.7) }]}
                          numberOfLines={2}
                        >
                          → {finalUrl}
                        </Text>
                      ) : null}

                      {finalStatus ? (
                        <Text style={[styles.resultExpanded, { color: withAlpha(colors.icon, 0.65) }]}>
                          HTTP: {finalStatus}
                        </Text>
                      ) : null}

                      <Text style={[styles.resultMessage, { color: colors.icon }]}>{resultMessage}</Text>
                    </>
                  )
                )}
              </View>
            </Animated.View>
          )}

          <Animated.View
            entering={FadeInDown.delay(400).duration(600)}
            style={[styles.infoBlock, { borderColor: withAlpha(colors.icon, 0.1) }]}
          >
            <Text style={[styles.infoTitle, { color: colors.text }]}>Сілтеме қалай тексеріледі?</Text>

            <View style={styles.infoRow}>
              <MaterialIcons name="security" size={20} color={accentColor} />
              <Text style={[styles.infoText, { color: colors.icon }]}>
                Сілтемені ашып, финалдық URL-ді анықтайды
              </Text>
            </View>

            <View style={styles.infoRow}>
              <MaterialIcons name="domain" size={20} color={accentColor} />
              <Text style={[styles.infoText, { color: colors.icon }]}>
                Доменді және финалдық мекенжайды көрсетеді
              </Text>
            </View>

            <View style={styles.infoRow}>
              <MaterialIcons name="gpp-bad" size={20} color={accentColor} />
              <Text style={[styles.infoText, { color: colors.icon }]}>
                Google Safe Browsing дерекқорымен салыстырады
              </Text>
            </View>
          </Animated.View>

          <View style={styles.examples}>
            <Text style={[styles.examplesTitle, { color: colors.text }]}>Тексеруге болатын мысалдар:</Text>
            <View style={styles.exampleChips}>
              {[
                'https://google.com',
                'https://bit.ly/3xyzABC',
                'https://www.gov.kz',
                'https://testsafebrowsing.appspot.com/s/malware.html',
                'https://github.com',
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
                  onPress={() => setUrl(item)}
                >
                  <Text style={[styles.chipText, { color: colors.text }]}>
                    {item.length > 25 ? item.slice(0, 25) + '…' : item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.note, { borderColor: withAlpha(colors.icon, 0.1) }]}>
            <MaterialIcons name="info-outline" size={18} color={colors.icon} />
            <Text style={[styles.noteText, { color: colors.icon }]}>
              Барлық сілтемелер құпия сақталады. URL финалға дейін құрылғыда ашылады, кейін ғана
              қауіпсіздік тексеруі жүргізіледі.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Стили без изменений (опущены для краткости, но должны остаться полностью)
const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 30 },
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
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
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
    borderColor: 'rgba(0,0,0,0.05)',
  },
  inputLabel: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 6 },
  inputLabelText: { fontSize: 15, fontWeight: '500' },
  urlInputContainer: {
    borderWidth: 0.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  urlInput: { fontSize: 16, padding: 0 },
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
  clearButtonText: { fontSize: 14 },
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
  checkButtonText: { fontSize: 16, fontWeight: '600' },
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
  resultIcon: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' },
  resultContent: { flex: 1 },
  resultTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  resultDomain: { fontSize: 14, fontWeight: '500', marginBottom: 2 },
  resultExpanded: { fontSize: 13, marginBottom: 4, fontStyle: 'italic' },
  resultMessage: { fontSize: 14, lineHeight: 20 },
  infoBlock: {
    marginHorizontal: 20,
    marginTop: 24,
    padding: 20,
    borderRadius: 20,
    borderWidth: 0.5,
  },
  infoTitle: { fontSize: 18, fontWeight: '600', marginBottom: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  infoText: { flex: 1, fontSize: 14, lineHeight: 20 },
  examples: { marginHorizontal: 20, marginTop: 20 },
  examplesTitle: { fontSize: 16, fontWeight: '500', marginBottom: 12 },
  exampleChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 30, borderWidth: 0.5 },
  chipText: { fontSize: 13 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 24,
    padding: 16,
    borderRadius: 16,
    borderWidth: 0.5,
    gap: 12,
  },
  noteText: { flex: 1, fontSize: 13, lineHeight: 18 },
});