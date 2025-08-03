<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center py-6">
          <div>
            <h1 class="text-3xl font-bold text-gray-900">Email Dashboard</h1>
            <p class="text-gray-600">Welcome back, {{ authStore.user?.name || authStore.user?.email }}</p>
          </div>
          <div class="flex items-center space-x-4">
            <span class="text-sm text-gray-500">{{ authStore.user?.provider }}</span>
            <router-link
              to="/ai-agent"
              class="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
            >
              AI Agent
            </router-link>
            <button
              @click="authStore.logout"
              class="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900">Total Emails</h3>
          <p class="text-3xl font-bold text-blue-600">{{ stats?.totalEmails || 0 }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900">Unread</h3>
          <p class="text-3xl font-bold text-red-600">{{ stats?.unreadEmails || 0 }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900">Today</h3>
          <p class="text-3xl font-bold text-green-600">{{ stats?.todayEmails || 0 }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900">Provider</h3>
          <p class="text-3xl font-bold text-purple-600">{{ authStore.user?.provider || 'N/A' }}</p>
        </div>
      </div>

      <!-- Send Email Form -->
      <div class="bg-white rounded-lg shadow mb-8">
        <div class="px-6 py-4 border-b border-gray-200">
          <h2 class="text-xl font-semibold text-gray-900">Send Email</h2>
        </div>
        <div class="p-6">
          <form @submit.prevent="sendEmail" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">To</label>
              <input
                v-model="emailForm.to"
                type="email"
                required
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="recipient@example.com"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Subject</label>
              <input
                v-model="emailForm.subject"
                type="text"
                required
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Email subject"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Message</label>
              <textarea
                v-model="emailForm.body"
                required
                rows="4"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Your message..."
              ></textarea>
            </div>
            <div class="flex items-center">
              <input
                v-model="emailForm.isHtml"
                type="checkbox"
                id="isHtml"
                class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label for="isHtml" class="ml-2 block text-sm text-gray-900">Send as HTML</label>
            </div>
            <div class="flex justify-end">
              <button
                type="submit"
                :disabled="sendingEmail"
                class="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {{ sendingEmail ? 'Sending...' : 'Send Email' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Email List -->
      <div class="bg-white rounded-lg shadow">
        <div class="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 class="text-xl font-semibold text-gray-900">Recent Emails</h2>
          <button
            @click="emailsStore.syncEmails"
            :disabled="emailsStore.loading"
            class="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {{ emailsStore.loading ? 'Syncing...' : 'Sync Emails' }}
          </button>
        </div>
        <div class="divide-y divide-gray-200">
          <div
            v-for="email in emailsStore.emails"
            :key="email._id"
            class="px-6 py-4 hover:bg-gray-50 cursor-pointer"
            @click="viewEmail(email)"
          >
            <div class="flex items-center justify-between">
              <div class="flex-1">
                <div class="flex items-center space-x-2">
                  <span class="text-sm font-medium text-gray-900">{{ email.from }}</span>
                  <span v-if="!email.isRead" class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    New
                  </span>
                </div>
                <p class="text-sm font-medium text-gray-900 mt-1">{{ email.subject }}</p>
                <p class="text-sm text-gray-500 mt-1">{{ email.snippet }}</p>
                <p class="text-xs text-gray-400 mt-1">{{ formatDate(email.receivedAt) }}</p>
              </div>
              <div class="flex items-center space-x-2">
                <span class="text-xs text-gray-500">{{ email.provider }}</span>
                <button
                  @click.stop="markAsRead(email._id)"
                  v-if="!email.isRead"
                  class="text-blue-600 hover:text-blue-800 text-sm"
                >
                  Mark as read
                </button>
              </div>
            </div>
          </div>
        </div>
        <div v-if="emailsStore.emails.length === 0" class="px-6 py-8 text-center text-gray-500">
          No emails found. Click "Sync Emails" to load your emails.
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../store/auth'
import { useEmailsStore } from '../store/emails'
import type { EmailStats } from '../store/emails'

const authStore = useAuthStore()
const emailsStore = useEmailsStore()

const stats = ref<EmailStats | null>(null)
const sendingEmail = ref(false)
const emailForm = ref({
  to: '',
  subject: '',
  body: '',
  isHtml: false
})

onMounted(async () => {
  try {
    await emailsStore.fetchEmails()
    await fetchStats()
  } catch (error) {
    console.error('Error initializing dashboard:', error)
  }
})

const fetchStats = async () => {
  try {
    const response = await fetch('/api/stats', {
      credentials: 'include'
    })
    if (response.ok) {
      stats.value = await response.json()
    } else {
      console.error('Failed to fetch stats:', response.status)
    }
  } catch (error) {
    console.error('Error fetching stats:', error)
  }
}

const sendEmail = async () => {
  sendingEmail.value = true
  try {
    const response = await fetch('/api/emails/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(emailForm.value)
    })
    
    if (response.ok) {
      const result = await response.json()
      alert(`Email sent successfully! Message ID: ${result.messageId}`)
      // Reset form
      emailForm.value = { to: '', subject: '', body: '', isHtml: false }
    } else {
      const error = await response.json()
      alert(`Error sending email: ${error.error}`)
    }
  } catch (error) {
    console.error('Error sending email:', error)
    alert('Error sending email')
  } finally {
    sendingEmail.value = false
  }
}

const viewEmail = (email: any) => {
  // TODO: Implement email detail view
  console.log('View email:', email)
}

const markAsRead = async (emailId: string) => {
  try {
    await emailsStore.markAsRead(emailId)
  } catch (error) {
    console.error('Error marking email as read:', error)
  }
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString()
}
</script> 