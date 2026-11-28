/**
 * Instalação do PWA.
 *
 * Chrome/Edge/Android disparam `beforeinstallprompt`; guardamos o evento para
 * abrir o diálogo nativo por um botão. O iOS (Safari) não tem esse evento:
 * a instalação é manual, por "Compartilhar → Adicionar à Tela de Início".
 */
import { computed, ref } from 'vue'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const deferred = ref<BeforeInstallPromptEvent | null>(null)
const installed = ref(false)

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

// Registrado na carga do módulo: o evento pode disparar antes da tela abrir.
if (typeof window !== 'undefined') {
  installed.value = isStandalone()

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred.value = event as BeforeInstallPromptEvent
  })
  window.addEventListener('appinstalled', () => {
    installed.value = true
    deferred.value = null
  })
}

export function useInstallPrompt() {
  const canInstall = computed(() => !installed.value && deferred.value !== null)
  const isIos = computed(() => /iphone|ipad|ipod/i.test(navigator.userAgent))

  async function install(): Promise<boolean> {
    const event = deferred.value
    if (!event) return false
    await event.prompt()
    const { outcome } = await event.userChoice
    deferred.value = null
    return outcome === 'accepted'
  }

  return { canInstall, installed, isIos, install }
}
