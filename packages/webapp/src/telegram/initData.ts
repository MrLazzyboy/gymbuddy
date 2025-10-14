let cachedInitData = '';

export const initTelegram = () => {
  if (typeof window === 'undefined') {
    return '';
  }
  const telegram = (window as unknown as { Telegram?: { WebApp?: { initData: string; ready: () => void } } }).Telegram;
  if (telegram?.WebApp) {
    telegram.WebApp.ready();
    cachedInitData = telegram.WebApp.initData;
  }
  return cachedInitData;
};

export const getInitData = () => cachedInitData;
