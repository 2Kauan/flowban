import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'As variáveis de ambiente do Supabase não estão definidas. Verifique seu arquivo .env'
  );
}

const isBrowser = typeof window !== 'undefined';

// Adaptador de Storage simplificado (LocalStorage síncrono)
// O IndexedDB assíncrono causava race condition no fluxo OAuth:
// o parâmetro 'state' não era gravado a tempo antes do redirecionamento
// para o Google, resultando em 'bad_oauth_state' no callback.
const customStorage = {
  getItem(key: string): Promise<string | null> {
    if (!isBrowser) return Promise.resolve(null);
    return Promise.resolve(window.localStorage.getItem(key));
  },
  setItem(key: string, value: string): Promise<void> {
    if (!isBrowser) return Promise.resolve();
    window.localStorage.setItem(key, value);
    return Promise.resolve();
  },
  removeItem(key: string): Promise<void> {
    if (!isBrowser) return Promise.resolve();
    window.localStorage.removeItem(key);
    return Promise.resolve();
  }
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: customStorage
  }
});

let channelCounter = 0;

export function createUniqueChannel(prefix: string) {
  channelCounter = (channelCounter + 1) % 1000000;
  const uniqueId = `${prefix}_${Math.random().toString(36).substring(2, 9)}_${Date.now()}_${channelCounter}`;
  return supabase.channel(uniqueId);
}
