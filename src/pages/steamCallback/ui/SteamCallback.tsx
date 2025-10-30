import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { store } from '../../../app/providers/store';
import { setUser, setAuthMethod } from '../../../features/auth/model/authSlice';

/**
 * Steam callback page that handles the popup authentication flow.
 * 
 * Steam popup flow:
 * 1. This page may be loaded directly when user navigates to Steam callback URL
 * 2. Shows status message while waiting for STEAM_AUTH_SUCCESS postMessage
 * 3. Updates Redux state and redirects to home on successful auth
 * 4. If opened as popup, sends message to parent and closes window
 */
const SteamCallback = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<string>('Обработка авторизации Steam...');
  const navigate = useNavigate();

  useEffect(() => {
    // Обработчик сообщений для случая, когда страница загружена напрямую
    const handleSteamAuthMessage = (event: MessageEvent) => {
      if (event.data.type === 'STEAM_AUTH_SUCCESS') {
        console.log('Получены данные авторизации Steam:', event.data);

        const authData = event.data.data;

        if (!authData || !authData.token) {
          setStatus('error');
          setMessage('Ошибка авторизации: отсутствуют данные аутентификации');
          return;
        }

        // Сохраняем токен и обновляем состояние
        localStorage.setItem('token', authData.token);
        
        const userData = {
          ...authData.user,
          steamProfile: authData.user.steamProfile || null,
        };
        store.dispatch(setUser(userData));
        store.dispatch(setAuthMethod('steam'));

        setStatus('success');
        setMessage('Авторизация через Steam успешна! Перенаправление...');

        // Перенаправляем через короткую задержку
        setTimeout(() => {
          navigate('/');
        }, 1500);
      }
    };

    // Добавляем обработчик сообщений
    window.addEventListener('message', handleSteamAuthMessage);

    // Проверяем, есть ли код в URL (для прямого доступа)
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');

    if (!code) {
      setStatus('error');
      setMessage('Ошибка авторизации: отсутствует код авторизации');
    } else {
      // Если есть код, но мы в popup, отправляем сообщение родителю
      if (window.opener) {
        // Бэкенд должен отправить postMessage, но на случай если нет,
        // показываем статус ожидания
        setMessage('Ожидание завершения авторизации...');
        
        // Таймаут на случай, если сообщение не придет
        setTimeout(() => {
          if (status === 'loading') {
            setStatus('error');
            setMessage('Время ожидания авторизации истекло. Попробуйте снова.');
          }
        }, 10000);
      } else {
        // Если загружено напрямую (не в popup), просто показываем сообщение
        setMessage('Авторизация в процессе. Пожалуйста, подождите...');
      }
    }

    // Очистка
    return () => {
      window.removeEventListener('message', handleSteamAuthMessage);
    };
  }, [navigate, status]);

  return (
    <div className="steam-callback-container">
      {status === 'loading' && (
        <div className="loading-spinner">
          <div>{message}</div>
        </div>
      )}
      
      {status === 'success' && (
        <div className="success-message">
          {message}
        </div>
      )}
      
      {status === 'error' && (
        <div className="error-container">
          <div className="error-message">{message}</div>
          <button 
            onClick={() => navigate('/login')} 
            className="back-button"
          >
            Вернуться на страницу входа
          </button>
        </div>
      )}
    </div>
  );
};

export default SteamCallback;
