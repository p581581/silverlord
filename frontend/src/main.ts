import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'
import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import 'primeicons/primeicons.css'
import '@/assets/fonts/site-type.css'
import '@/assets/fonts/titling.css'
import '@/assets/palette.css'
import '@/assets/language-select.css'
import '@/assets/scroll-top.css'

import { i18n } from '@/i18n'
import router from '@/router'
import App from './App.vue'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(i18n)
app.use(PrimeVue, {
  theme: {
    preset: definePreset(Aura, {
      semantic: {
        list: { optionGroup: { fontWeight: 'var(--weight-semibold)' } },
      },
      components: {
        button: { root: { label: { fontWeight: 'var(--weight-medium)' } } },
        datatable: { columnTitle: { fontWeight: 'var(--weight-semibold)' }, columnFooter: { fontWeight: 'var(--weight-semibold)' } },
        datepicker: { title: { fontWeight: 'var(--weight-medium)' }, weekDay: { fontWeight: 'var(--weight-medium)' } },
        dialog: { title: { fontWeight: 'var(--weight-semibold)' } },
        drawer: { title: { fontWeight: 'var(--weight-semibold)' } },
        message: { text: { fontWeight: 'var(--weight-medium)' } },
        progressbar: { label: { fontWeight: 'var(--weight-semibold)' } },
        tag: { root: { fontWeight: 'var(--weight-bold)' } },
        toast: { summary: { fontWeight: 'var(--weight-medium)' }, detail: { fontWeight: 'var(--weight-medium)' } },
      },
    }),
    options: { darkModeSelector: '.dark' },
  },
})
app.use(ToastService)
app.use(ConfirmationService)

app.mount('#app')
