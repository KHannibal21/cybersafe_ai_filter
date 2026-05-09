import AsyncStorage from '@react-native-async-storage/async-storage';

export type CheckType = 'text' | 'link';

export interface HistoryItem {
  id: string; // уникальный ID (timestamp + random)
  type: CheckType;
  content: string; // текст или URL
  result: 'safe' | 'suspicious' | 'dangerous';
  message: string; // результат сообщения
  domain?: string; // только для ссылок (опционально)
  timestamp: number; // Date.now()
}

const STORAGE_KEY = 'cybersafe_history';
const MAX_HISTORY_ITEMS = 100; // ограничим количество записей

// ========== Валидация загруженных данных ==========
function isValidHistoryItem(item: any): item is HistoryItem {
  return (
    typeof item === 'object' &&
    item !== null &&
    typeof item.id === 'string' &&
    (item.type === 'text' || item.type === 'link') &&
    typeof item.content === 'string' &&
    ['safe', 'suspicious', 'dangerous'].includes(item.result) &&
    typeof item.message === 'string' &&
    (item.domain === undefined || typeof item.domain === 'string') &&
    typeof item.timestamp === 'number'
  );
}

// ========== Получить всю историю с валидацией ==========
export async function getHistory(): Promise<HistoryItem[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    if (!data) return [];

    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) {
      // Если данные повреждены – очищаем хранилище
      await AsyncStorage.removeItem(STORAGE_KEY);
      return [];
    }

    // Фильтруем только валидные записи
    const validItems = parsed.filter(isValidHistoryItem);
    if (validItems.length !== parsed.length) {
      // Если есть невалидные – сохраняем только валидные
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(validItems));
    }

    return validItems;
  } catch (e) {
    console.error('❌ Failed to load history:', e);
    return [];
  }
}

// ========== Сохранить новую проверку ==========
export async function saveCheck(
  item: Omit<HistoryItem, 'id' | 'timestamp'>
): Promise<void> {
  try {
    const history = await getHistory();
    const newItem: HistoryItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      timestamp: Date.now(),
    };

    // Добавляем в начало (иммутабельно)
    const updatedHistory = [newItem, ...history];

    // Ограничиваем количество записей
    if (updatedHistory.length > MAX_HISTORY_ITEMS) {
      updatedHistory.length = MAX_HISTORY_ITEMS;
    }

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
  } catch (e) {
    console.error('❌ Failed to save history:', e);
  }
}

// ========== Очистить всю историю ==========
export async function clearHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('❌ Failed to clear history:', e);
  }
}

// ========== Удалить одну запись по id ==========
export async function deleteHistoryItem(id: string): Promise<void> {
  try {
    const history = await getHistory();
    const filtered = history.filter((item) => item.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error('❌ Failed to delete item:', e);
  }
}