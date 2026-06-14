import { create } from 'zustand'
import { authApi } from '@/lib/api'
import type { User } from '@shared/types'

const USER_STORAGE_KEY = 'app_user'

interface UserStore {
  user: User | null
  isAuthenticated: boolean
  login: (username: string) => Promise<void>
  adminLogin: (username: string) => Promise<void>
  logout: () => void
}

function loadUserFromStorage(): User | null {
  try {
    const stored = localStorage.getItem(USER_STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored) as User
    }
  } catch {
    // ignore
  }
  return null
}

function saveUserToStorage(user: User): void {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
}

function clearUserFromStorage(): void {
  localStorage.removeItem(USER_STORAGE_KEY)
}

export const useUserStore = create<UserStore>((set) => {
  const initialUser = loadUserFromStorage()

  return {
    user: initialUser,
    isAuthenticated: !!initialUser,

    login: async (username: string) => {
      const user = await authApi.login(username)
      saveUserToStorage(user)
      set({ user, isAuthenticated: true })
    },

    adminLogin: async (username: string) => {
      const user = await authApi.adminLogin(username)
      saveUserToStorage(user)
      set({ user, isAuthenticated: true })
    },

    logout: () => {
      clearUserFromStorage()
      set({ user: null, isAuthenticated: false })
    },
  }
})
