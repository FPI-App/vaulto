import { Session } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createIsolatedAuthClient, supabase } from '../supabase';
import * as Linking from 'expo-linking';
import * as Crypto from 'expo-crypto';
import { parseAuthCallback } from './parseAuthCallback';
import { handleAuthCallback } from './handleAuthCallback';
import { createPendingAuthFlows, type PendingAuthStorage } from './pendingAuthFlows';

// SecureStore no existe en web (ahí no hay callbacks nativos); se usa memoria de la sesión.
const memoryPendingStorage = new Map<string, string>();
const pendingAuthStorage: PendingAuthStorage = Platform.OS === 'web'
  ? {
      getItem: async (key) => memoryPendingStorage.get(key) ?? null,
      setItem: async (key, value) => { memoryPendingStorage.set(key, value); },
      removeItem: async (key) => { memoryPendingStorage.delete(key); },
    }
  : {
      getItem: (key) => SecureStore.getItemAsync(key),
      setItem: (key, value) => SecureStore.setItemAsync(key, value),
      removeItem: (key) => SecureStore.deleteItemAsync(key),
    };
const pendingAuthFlows = createPendingAuthFlows(pendingAuthStorage);

interface AuthContextType {
  session: Session | null;
  initializing: boolean;
  authCallbackError: string | null;
  authCallbackSucceeded: boolean;
  isRecoveringPassword: boolean;
  signInWithPassword: (e: string, p: string) => Promise<void>;
  signUpWithPassword: (e: string, p: string) => Promise<void>;
  resetPassword: (e: string) => Promise<void>;
  completePasswordRecovery: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [authCallbackError, setAuthCallbackError] = useState<string | null>(null);
  const [authCallbackSucceeded, setAuthCallbackSucceeded] = useState(false);
  const [isRecoveringPassword, setIsRecoveringPassword] = useState(false);
  const authCallbackQueue = React.useRef<Promise<void>>(Promise.resolve());
  const lastHandledCallbackHash = React.useRef<string | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (event === 'PASSWORD_RECOVERY') setIsRecoveringPassword(true);
    });

    const processAuthUrl = (url: string) => {
      const callback = parseAuthCallback(url);
      if (!callback) return Promise.resolve();

      const operation = authCallbackQueue.current.then(async () => {
        let fingerprint: string;
        try {
          fingerprint = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, url);
        } catch {
          setAuthCallbackSucceeded(false);
          setAuthCallbackError('No pudimos procesar el enlace. Solicita uno nuevo e inténtalo otra vez.');
          return;
        }

        if (fingerprint === lastHandledCallbackHash.current) return;

        setAuthCallbackSucceeded(false);
        setAuthCallbackError(null);
        if (callback.type === 'error') {
          lastHandledCallbackHash.current = fingerprint;
          setAuthCallbackError('El enlace venció o ya fue utilizado. Solicita uno nuevo e inténtalo otra vez.');
          return;
        }

        const outcome = await handleAuthCallback(callback, {
          client: supabase,
          createIsolatedClient: createIsolatedAuthClient,
          pending: pendingAuthFlows,
        });
        if (outcome.status === 'ok') {
          if (outcome.isRecovery) setIsRecoveringPassword(true);
          lastHandledCallbackHash.current = fingerprint;
          setAuthCallbackError(null);
          setAuthCallbackSucceeded(true);
          return;
        }

        setAuthCallbackSucceeded(false);
        setAuthCallbackError(
          outcome.reason === 'unsolicited' || outcome.reason === 'mismatch'
            ? 'Este enlace no corresponde a una solicitud hecha desde este dispositivo. Solicita uno nuevo desde Vaulto.'
            : 'No pudimos confirmar el correo. Solicita un enlace nuevo e inténtalo otra vez.',
        );
      });
      authCallbackQueue.current = operation.then(() => undefined, () => undefined);
      return operation;
    };

    const linkSubscription = Linking.addEventListener('url', ({ url }) => {
      void processAuthUrl(url);
    });

    const initialize = async () => {
      try {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) await processAuthUrl(initialUrl);

        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
      } catch {
        setSession(null);
      } finally {
        setInitializing(false);
      }
    };

    void initialize();

    return () => {
      subscription.unsubscribe();
      linkSubscription.remove();
    };
  }, []);

  const value: AuthContextType = {
    session,
    initializing,
    authCallbackError,
    authCallbackSucceeded,
    isRecoveringPassword,
    signInWithPassword: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    signUpWithPassword: async (email, password) => {
      setAuthCallbackError(null);
      setAuthCallbackSucceeded(false);
      setIsRecoveringPassword(false);
      const redirectUrl = Linking.createURL('auth/callback');
      await pendingAuthFlows.register(email, 'signup');
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
        }
      });
      if (error) {
        await pendingAuthFlows.discard(email, 'signup');
        throw error;
      }
    },
    resetPassword: async (email) => {
      setAuthCallbackError(null);
      setAuthCallbackSucceeded(false);
      setIsRecoveringPassword(false);
      const redirectUrl = Linking.createURL('auth/callback');
      await pendingAuthFlows.register(email, 'recovery');
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl });
      if (error) {
        await pendingAuthFlows.discard(email, 'recovery');
        throw error;
      }
    },
    completePasswordRecovery: async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setIsRecoveringPassword(false);
      setAuthCallbackError(null);
    },
    signOut: async () => {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setIsRecoveringPassword(false);
      setAuthCallbackSucceeded(false);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};
