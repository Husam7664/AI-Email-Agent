import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export interface User {
  id: string
  email: string
  name: string
  provider: 'gmail' | 'outlook'
  isActive: boolean
  lastSync?: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const isAuthenticated = computed(() => !!user.value)

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

  // Configure axios defaults
  axios.defaults.baseURL = API_BASE_URL
  axios.defaults.withCredentials = true
  axios.defaults.timeout = 10000 // 10 second timeout

  const checkAuth = async () => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.get('/auth/me')
      user.value = response.data
    } catch (err: any) {
      user.value = null
      if (err.response?.status !== 401) {
        error.value = 'Failed to check authentication status'
        console.error('Auth check error:', err)
      }
    } finally {
      loading.value = false
    }
  }

  const loginWithGmail = () => {
    window.location.href = `${API_BASE_URL}/auth/google`
  }

  const loginWithOutlook = () => {
    window.location.href = `${API_BASE_URL}/auth/microsoft`
  }

  const logout = async () => {
    try {
      loading.value = true
      await axios.post('/auth/logout')
      user.value = null
    } catch (err: any) {
      error.value = 'Failed to logout'
    } finally {
      loading.value = false
    }
  }

  const clearError = () => {
    error.value = null
  }

  return {
    user,
    loading,
    error,
    isAuthenticated,
    checkAuth,
    loginWithGmail,
    loginWithOutlook,
    logout,
    clearError
  }
}) 