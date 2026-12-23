import { useEffect, useState } from 'react';

const LEGACY_APP_CALLBACK = 'com.boojumgames.app://oauth/callback';
const EXPO_APP_CALLBACK = 'boojum://oauth/callback';

export default function AndroidOAuthCallbackPage() {
  const [message, setMessage] = useState('Returning to the Boojum app…');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const state = params.get('state');
    const target = new URL(
      state?.startsWith('boojum.') ? EXPO_APP_CALLBACK : LEGACY_APP_CALLBACK
    );
    const code = params.get('code');
    const error = params.get('error');

    if (code) target.searchParams.set('code', code);
    if (error) target.searchParams.set('error', error);
    if (state) target.searchParams.set('state', state);

    window.location.replace(target.toString());

    const timeout = window.setTimeout(() => {
      setMessage('If the Boojum app did not open, return to the app and try Google Sign-In again.');
    }, 2500);

    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-8" style={{ color: '#e2e8f0' }}>
      <p>{message}</p>
    </div>
  );
}
