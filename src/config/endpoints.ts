const PRODUCTION_API_BASE_URL = 'https://api.boojumgames.com/api';
const LOCAL_API_BASE_URL = 'http://localhost:8000/api';

type CapacitorWindow = Window & {
  Capacitor?: {
    isNativePlatform?: () => boolean;
  };
};

export function isNativeApp(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return Boolean((window as CapacitorWindow).Capacitor?.isNativePlatform?.());
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export function getApiBaseUrl(): string {
  const fromEnv = import.meta.env.VITE_API_BASE_URL;
  if (fromEnv) {
    return trimTrailingSlash(fromEnv);
  }
  if (isNativeApp() || import.meta.env.MODE === 'android') {
    return PRODUCTION_API_BASE_URL;
  }
  return LOCAL_API_BASE_URL;
}

export function getDjangoBaseUrl(): string {
  const apiBaseUrl = getApiBaseUrl();
  return apiBaseUrl.replace(/\/api\/?$/, '') || 'http://localhost:8000';
}

export function getWsBaseUrl(): string {
  const env = import.meta.env.VITE_WS_BASE_URL;
  const source = env || getDjangoBaseUrl();
  return source.replace(/^http:/, 'ws:').replace(/^https:/, 'wss:');
}
