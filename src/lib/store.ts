import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api, setToken } from '@/lib/api-client'

export interface User {
  id: string
  email: string
  name: string
  role: 'ADMIN' | 'RESIDENT' | 'GUARD'
  phone?: string | null
  avatar?: string | null
  residentId?: string | null
  staffId?: string | null
}

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  fetchUser: () => Promise<void>
  updateUser: (user: User) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      login: async (email: string, password: string) => {
        set({ isLoading: true })
        try {
          const response = await api.post<{ token: string; user: User }>('/auth/login', { email, password })
          setToken(response.token)
          set({
            user: response.user,
            token: response.token,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (err) {
          set({ isLoading: false })
          throw err
        }
      },
      logout: () => {
        setToken(null)
        set({ user: null, token: null, isAuthenticated: false })
      },
      fetchUser: async () => {
        try {
          const user = await api.get<User>('/auth/me')
          set({ user, isAuthenticated: true })
        } catch {
          setToken(null)
          set({ user: null, token: null, isAuthenticated: false })
        }
      },
      updateUser: (user: User) => set({ user }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
)
