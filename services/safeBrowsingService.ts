import { fetchWithTimeout } from '@/utils/fetchUtils';
import { isValidUrl } from '@/utils/urlUtils';

// ============================================
// 🔑 КЛЮЧ API (EXPO_PUBLIC_)
// ============================================
const API_KEY = process.env.EXPO_PUBLIC_SAFE_BROWSING_API_KEY;

if (!API_KEY) {
  console.error('⚠️ EXPO_PUBLIC_SAFE_BROWSING_API_KEY не настроен!');
}

// ============================================
// 📌 ТИПЫ УГРОЗ
// ============================================
export const THREAT_TYPES = [
  'MALWARE',
  'SOCIAL_ENGINEERING',
  'UNWANTED_SOFTWARE',
  'POTENTIALLY_HARMFUL_APPLICATION',
  'THREAT_TYPE_UNSPECIFIED',
] as const;

export type ThreatType = typeof THREAT_TYPES[number];

// ============================================
// 📦 РЕЗУЛЬТАТ ПРОВЕРКИ
// ============================================
export interface SafeBrowsingResult {
  threat: boolean;
  threatTypes?: ThreatType[];
  message: string;
  platform?: string;
  cacheDuration?: string;
  apiError: boolean;
  debug?: {
    httpStatus?: number;
    reason?: string;
  };
}

// ============================================
// 🧠 ВНУТРЕННИЕ ХЕЛПЕРЫ
// ============================================

interface SafeBrowsingMatch {
  threatType?: string;
  platformType?: string;
  cacheDuration?: string;
}

interface SafeBrowsingResponse {
  matches?: SafeBrowsingMatch[];
  cacheDuration?: string;
}

function uniqueThreatTypes(matches: SafeBrowsingMatch[]): ThreatType[] {
  const set = new Set<ThreatType>();
  for (const m of matches) {
    const t = m?.threatType;
    if (THREAT_TYPES.includes(t as ThreatType)) {
      set.add(t as ThreatType);
    } else if (typeof t === 'string') {
      set.add('THREAT_TYPE_UNSPECIFIED');
    }
  }
  return Array.from(set);
}

function buildKzThreatMessage(types: ThreatType[]): string {
  let msg = 'Қауіпті сілтеме! ';
  if (types.includes('MALWARE')) msg += 'Зиянды бағдарлама. ';
  if (types.includes('SOCIAL_ENGINEERING')) msg += 'Фишинг. ';
  if (types.includes('UNWANTED_SOFTWARE')) msg += 'Қалаусыз бағдарлама. ';
  if (types.includes('POTENTIALLY_HARMFUL_APPLICATION')) msg += 'Ықтимал қауіпті бағдарлама. ';
  if (types.length === 0 || (types.length === 1 && types[0] === 'THREAT_TYPE_UNSPECIFIED')) {
    msg += 'Белгісіз қауіп. ';
  }
  return msg.trim();
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ============================================
// 🤖 ОСНОВНАЯ ФУНКЦИЯ ПРОВЕРКИ
// ============================================
export async function checkUrl(normalizedUrl: string): Promise<SafeBrowsingResult> {
  // 1. Валидация
  if (!isValidUrl(normalizedUrl)) {
    return {
      threat: false,
      message: 'Жарамсыз URL мекенжайы.',
      apiError: false,
      debug: { reason: 'invalid_url' },
    };
  }

  // 2. Отсутствие ключа – не блокируем, но помечаем ошибку API
  if (!API_KEY) {
    console.warn('⚠️ API ключ отсутствует, проверка не выполнена');
    return {
      threat: false,
      message: 'Қауіпсіздік тексеруі қолжетімсіз.',
      apiError: true,
      debug: { reason: 'missing_api_key' },
    };
  }

  const requestBody = {
    client: {
      clientId: 'cybersafe-ai-filter',
      clientVersion: '1.0.0',
    },
    threatInfo: {
      threatTypes: THREAT_TYPES,
      platformTypes: ['ANY_PLATFORM'],
      threatEntryTypes: ['URL'],
      threatEntries: [{ url: normalizedUrl }],
    },
  };

  const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${API_KEY}`;

  try {
    const response = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(requestBody),
      },
      12_000
    );

    // HTTP ошибка
    if (!response.ok) {
      const raw = await response.text().catch(() => '');
      const parsed = safeJsonParse(raw);
      console.error('❌ Safe Browsing HTTP error:', response.status);
      return {
        threat: false,
        message: 'Қауіпсіздік тексеруі қатемен аяқталды. Қайталап көріңіз.',
        apiError: true,
        debug: {
          httpStatus: response.status,
          reason: parsed ? 'http_error_with_json_body' : 'http_error_with_text_body',
        },
      };
    }

    // Парсинг JSON
    const data: SafeBrowsingResponse = await response.json().catch(() => ({}));
    const matches = data?.matches;
    const cacheDuration = data?.cacheDuration;

    if (Array.isArray(matches) && matches.length > 0) {
      const threatTypes = uniqueThreatTypes(matches);
      return {
        threat: true,
        threatTypes,
        message: buildKzThreatMessage(threatTypes),
        platform: 'ANY_PLATFORM',
        cacheDuration,
        apiError: false,
      };
    }

    // Угроз нет
    return {
      threat: false,
      message: 'Қауіпсіз сілтеме. Зиянды контент табылмады.',
      cacheDuration,
      apiError: false,
    };
  } catch (err: any) {
    const isAbort =
      typeof err?.name === 'string' && err.name.toLowerCase().includes('abort');
    console.error('❌ Safe Browsing API error:', isAbort ? 'timeout' : err);
    return {
      threat: false,
      message: isAbort
        ? 'Қауіпсіздік тексеруі ұзаққа созылды. Интернетті тексеріп, қайта көріңіз.'
        : 'Қауіпсіздік тексеруі қатемен аяқталды. Қайталап көріңіз.',
      apiError: true,
      debug: { reason: isAbort ? 'timeout' : 'network_or_runtime_error' },
    };
  }
}