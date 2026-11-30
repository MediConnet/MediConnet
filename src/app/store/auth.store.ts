import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { env } from '../config/env';
import { logger } from '../../shared/lib/logger';
import { normalizeProviderType } from '../../shared/lib/normalizeProviderType';

// 1. Definición de Tipos
interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  tipo?: string | null;
  providerId?: string | null;
}

interface AuthState {
  // Estado
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  
  // Acciones
  login: (user: User, token: string) => void;
  // Cambiamos a Promise<void> porque ahora hace una petición de red
  logout: () => Promise<void>; 
  updateUser: (userData: Partial<User>) => void;
}

// Asegurar que API_URL siempre termine en /api
const API_URL = env.API_URL.endsWith('/api') 
  ? env.API_URL 
  : `${env.API_URL.replace(/\/$/, '')}/api`;

// Creación del Store con Persistencia
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // --- Estado Inicial ---
      user: null,
      token: null,
      isAuthenticated: false,

      // --- Acciones ---
      
      login: (user, token) => {
        const normalizedUser = {
          ...user,
          tipo: user.tipo ? normalizeProviderType(user.tipo) : user.tipo,
        };

        // 1. Actualizamos el estado de Zustand
        set({ 
          user: normalizedUser, 
          token, 
          isAuthenticated: true 
        });

        // 2. Compatibilidad Legacy
        try {
          localStorage.setItem('accessToken', token);
          // El refresh token lo guarda http.ts al recibirlo del login; aqui
          // solo se limpia al cerrar sesion.
        } catch (e) {
          console.error("Error saving legacy tokens", e);
        }
      },

      logout: async () => {
        // 1. Intentar avisar al Backend (Fire & Forget)
        // Obtenemos el token ANTES de borrar el estado
        const token = get().token;

        if (token) {
          try {
            // Usamos fetch nativo para evitar dependencias circulares con axios/httpClient
            // Se manda el refresh token: es el que identifica la sesion en el
            // servidor, asi se cierra solo esta y no las de otros dispositivos.
            const refreshToken = localStorage.getItem('refreshToken');
            await fetch(`${API_URL}/auth/logout`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(refreshToken ? { refreshToken } : {}),
            });
            logger.log('✅ [STORE] Sesión revocada en el servidor');
          } catch (error) {
            // Si falla (ej: servidor caído), no importa, seguimos borrando lo local
            logger.warn('⚠️ [STORE] No se pudo notificar al servidor (logout offline):', error);
          }
        }

        // 2. Limpiamos estado de Zustand (UI Update)
        set({ 
          user: null, 
          token: null, 
          isAuthenticated: false 
        });

        // 3. Limpieza Legacy
        localStorage.removeItem('accessToken');
        localStorage.removeItem('auth-token'); 
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');      
      },

      updateUser: (userData) => {
        const currentUser = get().user;
        if (currentUser) {
          const merged = { ...currentUser, ...userData };
          if (merged.tipo) {
            merged.tipo = normalizeProviderType(merged.tipo);
          }
          set({ user: merged });
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.user?.tipo) {
          state.user.tipo = normalizeProviderType(state.user.tipo);
        }
      },
    }
  )
);