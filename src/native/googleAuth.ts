import { Browser } from '@capacitor/browser';
import { authAPI } from '../services/api';
import { isNativeApp } from '../config/endpoints';

const PKCE_VERIFIER_KEY = 'boojum_google_pkce_verifier';
const PKCE_STATE_KEY = 'boojum_google_oauth_state';
export const ANDROID_OAUTH_REDIRECT_URI = 'https://www.boojumgames.com/oauth/android-callback';
export const ANDROID_OAUTH_SCHEME = 'com.boojumgames.app';

function randomUrlSafeString(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function sha256Base64Url(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function storePkceSession(verifier: string, state: string): void {
  sessionStorage.setItem(PKCE_VERIFIER_KEY, verifier);
  sessionStorage.setItem(PKCE_STATE_KEY, state);
}

export function consumePkceSession(): { verifier: string | null; state: string | null } {
  const verifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
  const state = sessionStorage.getItem(PKCE_STATE_KEY);
  sessionStorage.removeItem(PKCE_VERIFIER_KEY);
  sessionStorage.removeItem(PKCE_STATE_KEY);
  return { verifier, state };
}

export async function startNativeGoogleSignIn(): Promise<void> {
  if (!isNativeApp()) {
    throw new Error('Native Google Sign-In is only available in the Android app');
  }

  const clientId = await authAPI.getGoogleClientId();
  const verifier = randomUrlSafeString(64);
  const state = randomUrlSafeString(24);
  const challenge = await sha256Base64Url(verifier);
  storePkceSession(verifier, state);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: ANDROID_OAUTH_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
    access_type: 'online',
  });

  await Browser.open({
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    presentationStyle: 'popover',
  });
}

export async function completeNativeGoogleSignIn(callbackUrl: string): Promise<{
  accessToken: string;
}> {
  const parsed = new URL(callbackUrl);
  const error = parsed.searchParams.get('error');
  if (error) {
    throw new Error(error);
  }

  const code = parsed.searchParams.get('code');
  const returnedState = parsed.searchParams.get('state');
  const { verifier, state } = consumePkceSession();

  if (!code || !verifier) {
    throw new Error('Google Sign-In did not return an authorization code');
  }
  if (!state || !returnedState || state !== returnedState) {
    throw new Error('Google Sign-In state mismatch');
  }

  const response = await authAPI.googleExchangeCode({
    code,
    code_verifier: verifier,
    redirect_uri: ANDROID_OAUTH_REDIRECT_URI,
  });

  if (!response.access_token) {
    throw new Error('Google Sign-In did not return an access token');
  }

  return { accessToken: response.access_token };
}

export function isAndroidOAuthCallbackUrl(url: string): boolean {
  return url.startsWith(`${ANDROID_OAUTH_SCHEME}://oauth/callback`);
}
