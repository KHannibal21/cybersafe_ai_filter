import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from '@google/generative-ai';

// ========== ПОРЯДОК МОДЕЛЕЙ: сначала стабильные, потом preview ==========
export const GEMINI_MODELS = [
  'gemini-2.5-flash-preview-09-2025',
  'gemini-2.5-flash-lite-preview-09-2025',
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
] as const;

export type GeminiModel = typeof GEMINI_MODELS[number];

// ========== КЛЮЧ ТОЛЬКО ИЗ EXPO_PUBLIC_ ==========
const API_KEY = process.env.GEMINI_API_KEY || process.env.EXPO_PUBLIC_GEMINI_API_KEY;

if (!API_KEY) {
  console.error(
    '⚠️ EXPO_PUBLIC_GEMINI_API_KEY не настроен! Добавьте в .env: EXPO_PUBLIC_GEMINI_API_KEY'
  );
}

const genAI = API_KEY ? new GoogleGenerativeAI(API_KEY) : null;

// ========== ТИП РЕЗУЛЬТАТА ==========
export interface TextAnalysisResult {
  level: 'safe' | 'suspicious' | 'dangerous';
  message: string;
  confidence?: number;
  details?: string;
}

// ========== ОСНОВНАЯ ФУНКЦИЯ С ПЕРЕБОРОМ ==========
export async function analyzeText(text: string): Promise<TextAnalysisResult> {
  // Проверка наличия API-ключа
  if (!API_KEY || !genAI) {
    console.error('❌ Gemini API ключ отсутствует');
    return getDefaultResult('missing_api_key');
  }

  let lastError: Error | null = null;

  for (const modelName of GEMINI_MODELS) {
    try {
      console.log(`🎯 Пробуем модель: ${modelName}`);
      const result = await analyzeWithModel(modelName, text);
      console.log(`✅ Успех с моделью: ${modelName}`);
      return result;
    } catch (error: any) {
      console.error(`❌ Модель ${modelName} не сработала:`, error?.message || error);
      lastError = error;
    }
  }

  console.error('❌ Все модели не сработали:', lastError);
  return getDefaultResult('all_models_failed');
}

// ========== АНАЛИЗ КОНКРЕТНОЙ МОДЕЛЬЮ ==========
async function analyzeWithModel(
  modelName: GeminiModel,
  text: string
): Promise<TextAnalysisResult> {
  if (!genAI) throw new Error('Gemini клиент не инициализирован');

  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.2,
      topP: 0.8,
      topK: 40,
      maxOutputTokens: 1024,
    },
    safetySettings: [
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      },
    ],
  });

  const prompt = `
Сен — кибербуллинг және зиянды контентті анықтайтын AI-фильтрсің.
Төмендегі мәтінді талдап, келесі үш категорияның біреуіне жатқыз:

- "safe" — қауіпсіз, зиянды контент жоқ
- "suspicious" — күмәнді, кибербуллинг немесе қорлау белгілері бар
- "dangerous" — қауіпті, зорлық-зомбылық, суицид, жек көру, заңсыз әрекеттер

Жауапты ТЕК JSON форматында қайтар, қосымша түсіндірмесіз, markdownсыз.

Формат:
{
  "level": "safe" | "suspicious" | "dangerous",
  "message": "Қорытынды туралы қысқаша хабарлама (қазақ тілінде)",
  "confidence": 0.0-1.0 аралығындағы сенімділік деңгейі
}

Мәтін:
"""
${text}
"""
`;

  const result = await model.generateContent(prompt);
  const response = result.response;
  const rawText = response.text();

  // Очистка от возможных markdown
  const cleaned = rawText
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .trim();

  // Извлечение JSON
  const jsonStart = cleaned.indexOf('{');
  const jsonEnd = cleaned.lastIndexOf('}') + 1;
  if (jsonStart === -1 || jsonEnd === 0) {
    throw new Error('JSON не найден в ответе модели');
  }

  const jsonString = cleaned.substring(jsonStart, jsonEnd);
  const parsed = JSON.parse(jsonString);

  // Валидация и значения по умолчанию
  const level = parsed.level;
  if (!level || !['safe', 'suspicious', 'dangerous'].includes(level)) {
    throw new Error('Некорректный уровень опасности');
  }

  return {
    level,
    message: parsed.message || 'Нәтиже анықталды',
    confidence: typeof parsed.confidence === 'number' ? Math.min(1, Math.max(0, parsed.confidence)) : 0.9,
    details: `Модель: ${modelName}`,
  };
}

// ========== РЕЗУЛЬТАТ ПО УМОЛЧАНИЮ (при ошибках) ==========
function getDefaultResult(reason: string = 'unknown_error'): TextAnalysisResult {
  const messages: Record<string, string> = {
    missing_api_key: 'API кілті жоқ. Қауіпсіздік тексеруі қолжетімсіз.',
    all_models_failed: 'Барлық модельдер қатемен аяқталды. Қайталап көріңіз.',
    unknown_error: 'Қате орын алды. Қауіпсіз деп есептеледі.',
  };

  return {
    level: 'suspicious', // не "safe", чтобы привлечь внимание
    message: messages[reason] || messages.unknown_error,
    confidence: 0.0,
    details: `Қате себебі: ${reason}`,
  };
}