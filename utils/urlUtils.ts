/**
 * ======================================================
 * 🧰 УТИЛИТЫ ДЛЯ РАБОТЫ С URL (ПРОДАКШН-РЕДИ)
 * ======================================================
 */

import { fetchWithTimeout } from './fetchUtils';

// Список известных сокращателей
export const SHORTENER_DOMAINS = [
  'bit.ly', 'tinyurl.com', 'goo.gl', 'clck.ru', 'shortlink', 'shorturl',
  't.co', 'ow.ly', 'is.gd', 'buff.ly', 'adf.ly', 'cutt.ly', 'rb.gy',
  'short.gy', 's.id', 'soo.gd', 'shorte.st', 'bc.vc', 'qr.ae', 'v.gd',
  '2.gp', 'tiny.cc', 'tr.im', 'zip.net', 'moourl.com', 'short.ie',
  'yep.it', 'x.co', 'chilp.it',
];

const MAX_REDIRECTS = 8;
const REQUEST_TIMEOUT_MS = 10_000;

// ======================================================
// ✅ ВАЛИДАЦИЯ / НОРМАЛИЗАЦИЯ
// ======================================================

/**
 * Проверяет, является ли строка валидным HTTP/HTTPS URL.
 * Добавляет https:// при необходимости.
 */
export function isValidUrl(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withProto);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Нормализует URL: добавляет протокол, возвращает href.
 * null – если невалиден.
 */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(normalized);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.href;
  } catch {
    return null;
  }
}

/**
 * Извлекает домен (hostname) без www.
 */
export function extractDomain(url: string): string | null {
  const normalized = normalizeUrl(url);
  if (!normalized) return null;
  try {
    const urlObj = new URL(normalized);
    return urlObj.hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }
}

// ======================================================
// 🔍 ПРОВЕРКА НА СОКРАЩАТЕЛЬ
// ======================================================

export function isShortUrl(url: string): boolean {
  const domain = extractDomain(url);
  if (!domain) return false;
  const d = domain.toLowerCase();
  return SHORTENER_DOMAINS.some(
    (s) => d === s || d.endsWith(`.${s}`));
}

// ======================================================
// 🔄 РУЧНОЕ СЛЕДОВАНИЕ РЕДИРЕКТАМ (С ЛИМИТОМ)
// ======================================================

export type ResolveFinalUrlResult = {
  inputUrl: string;          // нормализованный вход
  finalUrl: string;          // конечный URL
  redirected: boolean;       // был хотя бы один редирект
  hops: number;             // количество переходов
  ok: boolean;              // успешно получен ответ
  status?: number;          // финальный HTTP статус
  error?: 'invalid_url' | 'timeout' | 'network' | 'too_many_redirects' | 'invalid_redirect';
};

/**
 * Резолвит финальный URL с ручным контролем редиректов.
 * - сначала HEAD, если не поддерживается – GET
 * - ограничение MAX_REDIRECTS
 * - таймаут на каждый запрос
 */
export async function resolveFinalUrl(
  url: string,
  maxRedirects: number = MAX_REDIRECTS
): Promise<ResolveFinalUrlResult> {
  const normalized = normalizeUrl(url);
  if (!normalized) {
    return {
      inputUrl: url,
      finalUrl: url,
      redirected: false,
      hops: 0,
      ok: false,
      error: 'invalid_url',
    };
  }

  let currentUrl = normalized;
  let hops = 0;
  let finalStatus: number | undefined;

  // Пытаемся сначала HEAD, при ошибке переключаемся на GET
  const tryMethod = async (method: 'HEAD' | 'GET'): Promise<Response | null> => {
    try {
      return await fetchWithTimeout(
        currentUrl,
        {
          method,
          redirect: 'manual', // отключаем автоматическое следование
          headers: {
            // Для GET добавляем заголовки, чтобы не скачивать тело
            ...(method === 'GET' && {
              Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Encoding': 'identity', // отключаем сжатие для скорости
            }),
          },
        },
        REQUEST_TIMEOUT_MS
      );
    } catch {
      return null;
    }
  };

  // Функция для одного шага редиректа
  const followOneRedirect = async (url: string): Promise<{
    nextUrl: string | null;
    status: number;
    response: Response | null;
  }> => {
    // 1. Пробуем HEAD
    let response = await tryMethod('HEAD');
    let usedMethod: 'HEAD' | 'GET' = 'HEAD';

    // 2. Если HEAD не удался (ошибка или метод не разрешён), пробуем GET
    if (!response || response.status === 405) {
      response = await tryMethod('GET');
      usedMethod = 'GET';
    }

    if (!response) {
      return { nextUrl: null, status: 0, response: null };
    }

    const status = response.status;
    // Редиректы: 301, 302, 303, 307, 308
    if ([301, 302, 303, 307, 308].includes(status)) {
      const location = response.headers.get('location');
      if (!location) {
        return { nextUrl: null, status, response };
      }
      try {
        const next = new URL(location, url).href;
        return { nextUrl: next, status, response };
      } catch {
        return { nextUrl: null, status, response };
      }
    }

    // Не редирект – финал
    return { nextUrl: null, status, response };
  };

  while (hops < maxRedirects) {
    const { nextUrl, status, response } = await followOneRedirect(currentUrl);
    finalStatus = status;

    if (!response) {
      // Сетевая ошибка / таймаут
      return {
        inputUrl: normalized,
        finalUrl: currentUrl,
        redirected: hops > 0,
        hops,
        ok: false,
        error: 'network',
        status: finalStatus,
      };
    }

    if (!nextUrl) {
      // Конец цепочки
      return {
        inputUrl: normalized,
        finalUrl: currentUrl,
        redirected: hops > 0,
        hops,
        ok: true,
        status: finalStatus,
      };
    }

    // Есть редирект
    currentUrl = nextUrl;
    hops++;
  }

  // Превышен лимит редиректов
  return {
    inputUrl: normalized,
    finalUrl: currentUrl,
    redirected: hops > 0,
    hops,
    ok: false,
    error: 'too_many_redirects',
    status: finalStatus,
  };
}

/**
 * Упрощённая функция: разворачивает короткую ссылку (всегда возвращает строку).
 * При ошибке возвращает нормализованный входной URL или исходный.
 */
export async function expandShortUrl(url: string): Promise<string> {
  const res = await resolveFinalUrl(url);
  if (res.ok && res.finalUrl) return res.finalUrl;
  const normalized = normalizeUrl(url);
  return normalized ?? url; // гарантированно строка
}