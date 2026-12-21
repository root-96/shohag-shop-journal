import { createApp } from 'vue'
import 'bootstrap/dist/css/bootstrap.min.css'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './styles.css'
import App from './App.vue'

createApp(App).mount('#app')

if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  const isGasHosted = Boolean(window.google && window.google.script && window.google.script.run)
  if (!isGasHosted) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './', updateViaCache: 'none' })
        .then((reg) => {
          if (reg && typeof reg.update === 'function') reg.update()
        })
        .catch(() => {})
    })
  }
}
