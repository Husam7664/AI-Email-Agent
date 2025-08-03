<template>
  <div class="p-4 bg-white rounded-lg shadow">
    <h2 class="text-xl font-bold mb-4">Frontend Test Component</h2>
    
    <div class="space-y-4">
      <!-- Backend Connection Test -->
      <div>
        <h3 class="font-semibold">Backend Connection:</h3>
        <p v-if="backendStatus === 'loading'" class="text-blue-600">Testing...</p>
        <p v-else-if="backendStatus === 'success'" class="text-green-600">✅ Connected</p>
        <p v-else class="text-red-600">❌ Failed: {{ backendError }}</p>
      </div>

      <!-- Auth Store Test -->
      <div>
        <h3 class="font-semibold">Auth Store:</h3>
        <p>Is Authenticated: {{ authStore.isAuthenticated ? 'Yes' : 'No' }}</p>
        <p>User: {{ authStore.user?.email || 'None' }}</p>
        <p>Loading: {{ authStore.loading ? 'Yes' : 'No' }}</p>
        <p v-if="authStore.error" class="text-red-600">Error: {{ authStore.error }}</p>
      </div>

      <!-- Emails Store Test -->
      <div>
        <h3 class="font-semibold">Emails Store:</h3>
        <p>Emails Count: {{ emailsStore.emails.length }}</p>
        <p>Loading: {{ emailsStore.loading ? 'Yes' : 'No' }}</p>
        <p v-if="emailsStore.error" class="text-red-600">Error: {{ emailsStore.error }}</p>
      </div>

      <!-- Test Buttons -->
      <div class="space-x-2">
        <button 
          @click="testBackend" 
          class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Test Backend
        </button>
        <button 
          @click="testAuth" 
          class="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          Test Auth
        </button>
        <button 
          @click="testEmails" 
          class="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
        >
          Test Emails
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../store/auth'
import { useEmailsStore } from '../store/emails'

const authStore = useAuthStore()
const emailsStore = useEmailsStore()

const backendStatus = ref<'loading' | 'success' | 'error'>('loading')
const backendError = ref('')

const testBackend = async () => {
  backendStatus.value = 'loading'
  try {
    const response = await fetch('/health')
    if (response.ok) {
      backendStatus.value = 'success'
    } else {
      backendStatus.value = 'error'
      backendError.value = `HTTP ${response.status}`
    }
  } catch (error) {
    backendStatus.value = 'error'
    backendError.value = error instanceof Error ? error.message : 'Unknown error'
  }
}

const testAuth = async () => {
  try {
    await authStore.checkAuth()
  } catch (error) {
    console.error('Auth test failed:', error)
  }
}

const testEmails = async () => {
  try {
    await emailsStore.fetchEmails()
  } catch (error) {
    console.error('Emails test failed:', error)
  }
}

onMounted(() => {
  testBackend()
})
</script> 