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
        list: { optionGroup: { fontWeight: '500' } },
      },
      components: {
        button: { root: { label: { fontWeight: '400' } } },
        datatable: { columnTitle: { fontWeight: '500' }, columnFooter: { fontWeight: '500' } },
        datepicker: { title: { fontWeight: '400' }, weekDay: { fontWeight: '400' } },
        dialog: { title: { fontWeight: '500' } },
        drawer: { title: { fontWeight: '500' } },
        message: { text: { fontWeight: '400' } },
        progressbar: { label: { fontWeight: '500' } },
        tag: { root: { fontWeight: '600' } },
        toast: { summary: { fontWeight: '400' }, detail: { fontWeight: '400' } },
      },
    }),
    options: { darkModeSelector: '.dark' },
  },
})
app.use(ToastService)
app.use(ConfirmationService)

app.mount('#app')
