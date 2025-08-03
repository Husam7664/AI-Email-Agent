<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center py-6">
          <div>
            <h1 class="text-3xl font-bold text-gray-900">AI Email Agent</h1>
            <p class="text-gray-600">Intelligent email processing and automation</p>
          </div>
          <div class="flex items-center space-x-4">
            <router-link
              to="/dashboard"
              class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              Back to Dashboard
            </router-link>
          </div>
        </div>
      </div>
    </header>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- AI Agent Stats -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900">Active Rules</h3>
          <p class="text-3xl font-bold text-blue-600">{{ prompts.length }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900">Emails Analyzed</h3>
          <p class="text-3xl font-bold text-green-600">{{ analyzedCount }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900">Auto-Replies</h3>
          <p class="text-3xl font-bold text-purple-600">{{ autoRepliesCount }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900">Accuracy</h3>
          <p class="text-3xl font-bold text-orange-600">{{ accuracy }}%</p>
        </div>
      </div>

      <!-- Add New Rule -->
      <div class="bg-white rounded-lg shadow mb-8">
        <div class="px-6 py-4 border-b border-gray-200">
          <h2 class="text-xl font-semibold text-gray-900">Add New Rule</h2>
        </div>
        <div class="p-6">
          <form @submit.prevent="addPrompt" class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label class="block text-sm font-medium text-gray-700">Rule Name</label>
                <input
                  v-model="newPrompt.name"
                  type="text"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Urgent Emails"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700">Description</label>
                <input
                  v-model="newPrompt.description"
                  type="text"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Brief description of the rule"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label class="block text-sm font-medium text-gray-700">Keywords</label>
                <input
                  v-model="newPrompt.conditions.keywords"
                  type="text"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="urgent, asap, emergency"
                />
                <p class="text-xs text-gray-500 mt-1">Comma-separated keywords</p>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700">Senders</label>
                <input
                  v-model="newPrompt.conditions.senders"
                  type="text"
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="boss@company.com, hr@company.com"
                />
                <p class="text-xs text-gray-500 mt-1">Comma-separated email addresses</p>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700">Action</label>
                <select
                  v-model="newPrompt.actions.type"
                  required
                  class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="reply">Auto-Reply</option>
                  <option value="forward">Forward</option>
                  <option value="categorize">Categorize</option>
                  <option value="archive">Archive</option>
                  <option value="flag">Flag</option>
                </select>
              </div>
            </div>

            <div v-if="newPrompt.actions.type === 'reply'">
              <label class="block text-sm font-medium text-gray-700">Reply Template</label>
              <textarea
                v-model="newPrompt.actions.template"
                rows="4"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Thank you for your email, {sender}. I will review your message regarding {subject} and respond within 24 hours."
              ></textarea>
              <p class="text-xs text-gray-500 mt-1">Use {sender}, {subject}, {date} for dynamic content</p>
            </div>

            <div v-if="newPrompt.actions.type === 'forward'">
              <label class="block text-sm font-medium text-gray-700">Forward To</label>
              <input
                v-model="newPrompt.actions.forwardTo"
                type="email"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="colleague@company.com"
              />
            </div>

            <div v-if="newPrompt.actions.type === 'categorize'">
              <label class="block text-sm font-medium text-gray-700">Category</label>
              <input
                v-model="newPrompt.actions.category"
                type="text"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Urgent, Meeting, Support"
              />
            </div>

            <div class="flex justify-end">
              <button
                type="submit"
                :disabled="addingPrompt"
                class="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {{ addingPrompt ? 'Adding...' : 'Add Rule' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Active Rules -->
      <div class="bg-white rounded-lg shadow mb-8">
        <div class="px-6 py-4 border-b border-gray-200">
          <h2 class="text-xl font-semibold text-gray-900">Active Rules</h2>
        </div>
        <div class="divide-y divide-gray-200">
          <div
            v-for="prompt in prompts"
            :key="prompt.id"
            class="px-6 py-4"
          >
            <div class="flex items-center justify-between">
              <div class="flex-1">
                <h3 class="text-lg font-medium text-gray-900">{{ prompt.name }}</h3>
                <p class="text-sm text-gray-600">{{ prompt.description }}</p>
                <div class="mt-2 flex items-center space-x-4 text-sm text-gray-500">
                  <span>Action: {{ prompt.actions.type }}</span>
                  <span v-if="prompt.conditions.keywords">Keywords: {{ prompt.conditions.keywords.join(', ') }}</span>
                  <span v-if="prompt.conditions.senders">Senders: {{ prompt.conditions.senders.join(', ') }}</span>
                </div>
              </div>
              <div class="flex items-center space-x-2">
                <button
                  @click="togglePrompt(prompt.id)"
                  :class="prompt.isActive ? 'bg-green-600' : 'bg-gray-400'"
                  class="text-white px-3 py-1 rounded text-sm"
                >
                  {{ prompt.isActive ? 'Active' : 'Inactive' }}
                </button>
                <button
                  @click="removePrompt(prompt.id)"
                  class="text-red-600 hover:text-red-800 text-sm"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
        <div v-if="prompts.length === 0" class="px-6 py-8 text-center text-gray-500">
          No rules configured. Add your first rule above.
        </div>
      </div>

      <!-- Test AI Analysis -->
      <div class="bg-white rounded-lg shadow">
        <div class="px-6 py-4 border-b border-gray-200">
          <h2 class="text-xl font-semibold text-gray-900">Test AI Analysis</h2>
        </div>
        <div class="p-6">
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700">Test Email Content</label>
            <textarea
              v-model="testEmailContent"
              rows="4"
              class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter test email content to see AI analysis..."
            ></textarea>
          </div>
          <button
            @click="testAnalysis"
            :disabled="testing"
            class="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {{ testing ? 'Analyzing...' : 'Test Analysis' }}
          </button>

          <!-- Analysis Results -->
          <div v-if="analysisResults" class="mt-6 space-y-4">
            <h3 class="text-lg font-medium text-gray-900">Analysis Results</h3>
            
            <!-- Decisions -->
            <div class="bg-blue-50 rounded-lg p-4">
              <h4 class="font-medium text-blue-900 mb-2">AI Decisions</h4>
              <div v-for="decision in analysisResults.decisions" :key="decision.action" class="mb-2">
                <div class="flex items-center space-x-2">
                  <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                        :class="getPriorityColor(decision.priority)">
                    {{ decision.priority }}
                  </span>
                  <span class="text-sm font-medium">{{ decision.action }}</span>
                  <span class="text-sm text-gray-600">{{ decision.reason }}</span>
                </div>
              </div>
            </div>

            <!-- Insights -->
            <div class="bg-green-50 rounded-lg p-4">
              <h4 class="font-medium text-green-900 mb-2">Email Insights</h4>
              <div class="space-y-2">
                <p class="text-sm"><strong>Summary:</strong> {{ analysisResults.insights.summary }}</p>
                <p class="text-sm"><strong>Sentiment:</strong> 
                  <span :class="getSentimentColor(analysisResults.insights.sentiment)">
                    {{ analysisResults.insights.sentiment }}
                  </span>
                </p>
                <div v-if="analysisResults.insights.keyPoints.length > 0">
                  <p class="text-sm font-medium">Key Points:</p>
                  <ul class="text-sm text-gray-600 list-disc list-inside">
                    <li v-for="point in analysisResults.insights.keyPoints" :key="point">{{ point }}</li>
                  </ul>
                </div>
                <div v-if="analysisResults.insights.suggestedActions.length > 0">
                  <p class="text-sm font-medium">Suggested Actions:</p>
                  <ul class="text-sm text-gray-600 list-disc list-inside">
                    <li v-for="action in analysisResults.insights.suggestedActions" :key="action">{{ action }}</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../store/auth'

const authStore = useAuthStore()

// Stats
const analyzedCount = ref(0)
const autoRepliesCount = ref(0)
const accuracy = ref(85)

// Prompts
const prompts = ref<any[]>([])
const addingPrompt = ref(false)
const newPrompt = ref({
  name: '',
  description: '',
  conditions: {
    keywords: '',
    senders: '',
    subjects: ''
  },
  actions: {
    type: 'reply',
    template: '',
    forwardTo: '',
    category: ''
  }
})

// Test Analysis
const testing = ref(false)
const testEmailContent = ref('')
const analysisResults = ref(null)

onMounted(async () => {
  await fetchPrompts()
})

const fetchPrompts = async () => {
  try {
    const response = await fetch('/api/ai/prompts', {
      credentials: 'include'
    })
    if (response.ok) {
      prompts.value = await response.json()
    }
  } catch (error) {
    console.error('Error fetching prompts:', error)
  }
}

const addPrompt = async () => {
  addingPrompt.value = true
  try {
    const promptData = {
      name: newPrompt.value.name,
      description: newPrompt.value.description,
      conditions: {
        keywords: newPrompt.value.conditions.keywords ? newPrompt.value.conditions.keywords.split(',').map(k => k.trim()) : [],
        senders: newPrompt.value.conditions.senders ? newPrompt.value.conditions.senders.split(',').map(s => s.trim()) : [],
        subjects: newPrompt.value.conditions.subjects ? newPrompt.value.conditions.subjects.split(',').map(s => s.trim()) : []
      },
      actions: {
        type: newPrompt.value.actions.type,
        template: newPrompt.value.actions.template,
        forwardTo: newPrompt.value.actions.forwardTo,
        category: newPrompt.value.actions.category
      }
    }

    const response = await fetch('/api/ai/prompts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(promptData)
    })

    if (response.ok) {
      await fetchPrompts()
      // Reset form
      newPrompt.value = {
        name: '',
        description: '',
        conditions: { keywords: '', senders: '', subjects: '' },
        actions: { type: 'reply', template: '', forwardTo: '', category: '' }
      }
    }
  } catch (error) {
    console.error('Error adding prompt:', error)
  } finally {
    addingPrompt.value = false
  }
}

const removePrompt = async (promptId: string) => {
  try {
    const response = await fetch(`/api/ai/prompts/${promptId}`, {
      method: 'DELETE',
      credentials: 'include'
    })
    if (response.ok) {
      await fetchPrompts()
    }
  } catch (error) {
    console.error('Error removing prompt:', error)
  }
}

const togglePrompt = async (promptId: string) => {
  // TODO: Implement toggle functionality
  console.log('Toggle prompt:', promptId)
}

const testAnalysis = async () => {
  if (!testEmailContent.value) return
  
  testing.value = true
  try {
    const response = await fetch('/api/ai/analyze/test-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        content: testEmailContent.value
      })
    })
    
    if (response.ok) {
      analysisResults.value = await response.json()
    }
  } catch (error) {
    console.error('Error testing analysis:', error)
  } finally {
    testing.value = false
  }
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'high': return 'bg-red-100 text-red-800'
    case 'medium': return 'bg-yellow-100 text-yellow-800'
    case 'low': return 'bg-green-100 text-green-800'
    default: return 'bg-gray-100 text-gray-800'
  }
}

const getSentimentColor = (sentiment: string) => {
  switch (sentiment) {
    case 'positive': return 'text-green-600'
    case 'negative': return 'text-red-600'
    case 'neutral': return 'text-gray-600'
    default: return 'text-gray-600'
  }
}
</script> 