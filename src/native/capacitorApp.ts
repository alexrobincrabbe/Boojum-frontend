import { App } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Browser } from '@capacitor/browser';
import { isNativeApp } from '../config/endpoints';
import {
  completeNativeGoogleSignIn,
  isAndroidOAuthCallbackUrl,
} from './googleAuth';

export const NATIVE_RESUME_EVENT = 'boojum:native-resume';
export const NATIVE_GOOGLE_RESULT_EVENT = 'boojum:native-google-result';

function closeOpenOverlays(): boolean {
  const overlay = document.querySelector('.sidebar-overlay') as HTMLElement | null;
  if (overlay) {
    overlay.click();
    return true;
  }
  return false;
}

export async function initNativeApp(): Promise<void> {
  if (!isNativeApp()) {
    return;
  }

  document.documentElement.classList.add('capacitor-android');

  try {
    await SystemBars.setStyle({ style: SystemBarsStyle.Dark });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch (error) {
    console.warn('[native] StatusBar setup failed', error);
  }

  Keyboard.addListener('keyboardWillShow', () => {
    document.documentElement.classList.add('keyboard-open');
  });
  Keyboard.addListener('keyboardWillHide', () => {
    document.documentElement.classList.remove('keyboard-open');
  });

  App.addListener('backButton', ({ canGoBack }) => {
    if (closeOpenOverlays()) {
      return;
    }
    if (canGoBack || window.history.length > 1) {
      window.history.back();
      return;
    }
    void App.minimizeApp();
  });

  App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      window.dispatchEvent(new Event(NATIVE_RESUME_EVENT));
    }
  });

  App.addListener('appUrlOpen', ({ url }) => {
    if (!isAndroidOAuthCallbackUrl(url)) {
      return;
    }
    void Browser.close().catch(() => undefined);
    void completeNativeGoogleSignIn(url)
      .then((result) => {
        window.dispatchEvent(
          new CustomEvent(NATIVE_GOOGLE_RESULT_EVENT, { detail: { accessToken: result.accessToken } }),
        );
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Google Sign-In failed';
        window.dispatchEvent(
          new CustomEvent(NATIVE_GOOGLE_RESULT_EVENT, { detail: { error: message } }),
        );
      });
  });

  try {
    await SplashScreen.hide();
  } catch {
    // Splash plugin is optional during web preview.
  }
}
