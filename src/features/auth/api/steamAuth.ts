import { store } from '../../../app/providers/store';
import { setUser, setAuthMethod } from '../model/authSlice';

// Базовый URL API
const API_URL = 'http://localhost:5000/api';

/**
 * Обработчик сообщений от окна авторизации Steam.
 * 
 * Steam popup flow:
 * 1. User clicks "Login with Steam" -> openSteamAuthWindow() opens popup
 * 2. Backend serves HTML page that handles Steam OAuth flow
 * 3. After successful auth, backend sends postMessage with STEAM_AUTH_SUCCESS
 * 4. This handler receives the message and updates Redux/localStorage
 */
const handleSteamAuthMessage = (event: MessageEvent) => {
  console.log('Получено сообщение в окне:', event.data);

  // Проверяем тип сообщения
  if (event.data.type === 'STEAM_AUTH_SUCCESS') {
    console.log('Получены данные авторизации Steam:', event.data);

    // Получаем данные авторизации
    const authData = event.data.data;

    if (!authData || !authData.token) {
      console.error(
        'Ошибка при авторизации через Steam: отсутствуют данные аутентификации'
      );
      return;
    }

    // Сохраняем токен в localStorage
    localStorage.setItem('token', authData.token);

    // Обновляем состояние Redux с поддержкой steamProfile поля
    const userData = {
      ...authData.user,
      steamProfile: authData.user.steamProfile || null,
    };
    store.dispatch(setUser(userData));
    store.dispatch(setAuthMethod('steam'));

    // Удаляем обработчик сообщений после обработки
    window.removeEventListener('message', handleSteamAuthMessage);

    // Перенаправляем на главную страницу
    window.location.href = '/';
  }
};

/**
 * Открывает окно авторизации Steam и настраивает обработчик сообщений.
 * 
 * Steam popup flow:
 * 1. Opens Steam OAuth URL in centered popup window
 * 2. Sets up message listener for STEAM_AUTH_SUCCESS
 * 3. Handles popup closure cleanup
 * 4. Message handler updates Redux state with user data (including steamProfile)
 */
export const openSteamAuthWindow = () => {
  // Удаляем существующий обработчик, если он есть
  window.removeEventListener('message', handleSteamAuthMessage);

  // Добавляем обработчик сообщений
  window.addEventListener('message', handleSteamAuthMessage);

  // Steam открывает авторизацию в новом окне
  const steamAuthUrl = `${API_URL}/auth/steam`;
  const width = 800;
  const height = 600;
  const left = window.screenX + (window.outerWidth - width) / 2;
  const top = window.screenY + (window.outerHeight - height) / 2;

  // Открываем окно авторизации
  const authWindow = window.open(
    steamAuthUrl,
    'Steam Login',
    `width=${width},height=${height},left=${left},top=${top}`
  );

  // Проверка закрытия окна без авторизации
  const checkWindowClosed = setInterval(() => {
    if (authWindow && authWindow.closed) {
      clearInterval(checkWindowClosed);
      window.removeEventListener('message', handleSteamAuthMessage);
    }
  }, 1000);
};
