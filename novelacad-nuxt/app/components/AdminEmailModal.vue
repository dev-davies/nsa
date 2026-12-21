<template>
  <div v-if="open" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
    <div class="fixed inset-0 bg-gray-900/60 backdrop-blur-sm" @click="close"></div>
    <div class="bg-white rounded-3xl w-full max-w-2xl shadow-2xl relative z-10 overflow-hidden max-h-[90vh] flex flex-col">
      <div class="px-8 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
        <div>
          <h3 class="text-xl font-heading font-black text-gray-800">{{ type === 'message' ? 'Reply to Enquiry' : 'Email Applicant' }}</h3>
          <p class="text-xs text-gray-500 mt-1">To: {{ recipientName }} &lt;{{ recipientEmail }}&gt;</p>
        </div>
        <button @click="close" class="w-10 h-10 rounded-xl text-gray-400 hover:bg-gray-100"><i class="fas fa-times"></i></button>
      </div>

      <div class="p-8 space-y-4 overflow-y-auto">
        <div v-if="type === 'registration'">
          <label class="text-[10px] uppercase tracking-wider font-bold text-gray-400 block mb-1">Template</label>
          <select v-model="template" @change="applyTemplate" class="w-full p-3 border border-gray-200 rounded-xl text-sm">
            <option value="">Blank</option>
            <option value="next">Next steps</option>
            <option value="docs">Request documents</option>
          </select>
        </div>
        <div>
          <label class="text-[10px] uppercase tracking-wider font-bold text-gray-400 block mb-1">Subject</label>
          <input v-model="subject" maxlength="200" class="w-full p-3 border border-gray-200 rounded-xl text-sm" />
        </div>
        <div>
          <label class="text-[10px] uppercase tracking-wider font-bold text-gray-400 block mb-1">Message</label>
          <textarea v-model="body" rows="10" class="w-full p-3 border border-gray-200 rounded-xl text-sm"></textarea>
          <p class="text-[11px] text-gray-400 mt-1">"Hi {{ firstName }}," and the Novel Academy sign-off are added automatically.</p>
        </div>

        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
        <p v-if="success" class="text-sm text-green-600">{{ success }}</p>

        <div v-if="history.length">
          <span class="text-[10px] uppercase tracking-wider font-bold text-gray-400 block mb-2">Previously sent</span>
          <ul class="space-y-1 text-xs text-gray-600 max-h-32 overflow-y-auto">
            <li v-for="h in history" :key="h.id" class="flex justify-between gap-3 p-2 bg-gray-50 rounded-lg">
              <span class="truncate">{{ h.subject }} <span class="text-gray-400">by {{ h.sent_by }}</span></span>
              <span :class="h.status === 'sent' ? 'text-green-600' : 'text-red-600'">{{ h.status }} · {{ h.sent_at }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="px-8 py-5 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
        <button @click="close" class="px-6 py-2.5 bg-white text-gray-700 border border-gray-200 font-bold rounded-xl">Close</button>
        <button @click="send" :disabled="sending || !subject.trim() || !body.trim()"
                class="px-6 py-2.5 bg-brand-500 text-white font-bold rounded-xl hover:bg-brand-600 disabled:opacity-50 flex items-center gap-2">
          <i :class="sending ? 'fas fa-spinner fa-spin' : 'fas fa-paper-plane'" class="text-xs"></i>
          {{ sending ? 'Sending...' : 'Send Email' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  open: boolean
  type: 'message' | 'registration'
  recordId: number
  recipientName: string
  recipientEmail: string
  defaultSubject?: string
  course?: string
}>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'sent'): void }>()

const subject = ref('')
const body = ref('')
const template = ref('')
const sending = ref(false)
const error = ref('')
const success = ref('')
const history = ref<any[]>([])

const firstName = computed(() => (props.recipientName || '').trim().split(/\s+/)[0] || 'there')

async function loadHistory() {
  try {
    history.value = await $fetch<any[]>('/api/admin/replies', { query: { type: props.type, id: props.recordId } })
  } catch { history.value = [] }
}

watch(() => props.open, (isOpen) => {
  if (!isOpen) return
  error.value = ''
  success.value = ''
  template.value = ''
  body.value = ''
  subject.value = props.type === 'message'
    ? `Re: ${props.defaultSubject || 'Your enquiry'}`
    : `Your Novel Academy application${props.course ? ` — ${props.course}` : ''}`
  loadHistory()
})

function applyTemplate() {
  const course = props.course || 'your chosen programme'
  if (template.value === 'next') {
    subject.value = `Next steps for your ${course} application`
    body.value = `Thank you for registering for ${course} at Novel Academy. We have reviewed your application and would like to take you through the next steps:\n\n1. Confirm your preferred start date by replying to this email.\n2. Complete payment using the details we will share with you.\n3. Visit us at 76, Adekunle Fajuyi Rd, Ibadan for orientation.\n\nIf you have any questions, reply to this email or call +234 811 369 5917.`
  } else if (template.value === 'docs') {
    subject.value = `Documents needed for your ${course} application`
    body.value = `To complete your enrolment for ${course}, please reply to this email with the following:\n\n- A valid means of identification\n- A passport photograph\n- Your highest qualification certificate\n\nWe will confirm once everything is received.`
  } else {
    body.value = ''
  }
}

async function send() {
  sending.value = true
  error.value = ''
  success.value = ''
  try {
    const res = await $fetch<{ message: string }>('/api/admin/send-email', {
      method: 'POST',
      body: { type: props.type, id: props.recordId, subject: subject.value, body: body.value },
    })
    success.value = res.message
    emit('sent')
    await loadHistory()
  } catch (e: any) {
    error.value = e?.data?.statusMessage || 'Failed to send email.'
    await loadHistory()
  } finally {
    sending.value = false
  }
}

function close() { emit('close') }
</script>
