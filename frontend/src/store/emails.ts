import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

// Configure axios for emails store
axios.defaults.timeout = 10000 // 10 second timeout

export interface Email {
  _id: string
  subject: string
  from: string
  to: string[]
  cc?: string[]
  snippet: string
  receivedAt: string
  isRead: boolean
  provider: 'gmail' | 'outlook'
  threadId?: string
}

export interface EmailStats {
  totalEmails: number
  unreadEmails: number
  todayEmails: number
  providerStats: {
    gmail?: number
    outlook?: number
  }
}

export const useEmailsStore = defineStore('emails', () => {
  const emails = ref<Email[]>([])
  const stats = ref<EmailStats | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  })

  const unreadCount = computed(() => 
    emails.value.filter(email => !email.isRead).length
  )

  const fetchEmails = async (page = 1, limit = 20, provider?: string) => {
    try {
      loading.value = true;
      error.value = null;
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString()
      });
      
      if (provider) {
        params.append('provider', provider);
      }
      
      const response = await axios.get(`/api/emails?${params}`);
      
      if (response.data.emails) {
        emails.value = response.data.emails;
        pagination.value = response.data.pagination;
      }
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to fetch emails';
      console.error('Error fetching emails:', err);
      // Set empty array on error to prevent undefined issues
      emails.value = [];
    } finally {
      loading.value = false;
    }
  };

  const fetchEmail = async (id: string) => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.get(`/api/emails/${id}`)
      return response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to fetch email'
      throw err
    } finally {
      loading.value = false
    }
  }

  const markAsRead = async (id: string) => {
    try {
      const response = await axios.put(`/api/emails/${id}/read`)
      
      // Update the email in the list
      const emailIndex = emails.value.findIndex(email => email._id === id)
      if (emailIndex !== -1) {
        emails.value[emailIndex] = response.data
      }
      
      return response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to mark email as read'
      throw err
    }
  }

  const syncEmails = async () => {
    try {
      loading.value = true;
      error.value = null;
      
      const response = await axios.post('/api/emails/sync');
      
      if (response.data.emails) {
        // Add new emails to the beginning of the list
        emails.value = [...response.data.emails, ...emails.value];
        console.log('Emails synced:', emails.value);
        
        // Update stats
        await fetchStats();
      }
      
      return response.data;
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to sync emails';
      console.error('Error syncing emails:', err);
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const fetchStats = async () => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.get('/api/stats')
      stats.value = response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to fetch stats'
      throw err
    } finally {
      loading.value = false
    }
  }

  const clearError = () => {
    error.value = null
  }

  return {
    emails,
    stats,
    loading,
    error,
    pagination,
    unreadCount,
    fetchEmails,
    fetchEmail,
    markAsRead,
    syncEmails,
    fetchStats,
    clearError
  }
}) 