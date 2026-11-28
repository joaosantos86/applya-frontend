<script setup lang="ts">
/** Tema (guardado só neste aparelho) e instalação do app (PWA). */
import { Download, Monitor, Moon, Smartphone, Sun } from '@lucide/vue'

import { computed } from 'vue'

import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { useInstallPrompt } from '@/composables/useInstallPrompt'
import { useLocale } from '@/composables/useLocale'
import { useTheme } from '@/composables/useTheme'
import type { ThemePreference } from '@/composables/useTheme'
import { useToast } from '@/composables/useToast'

import SettingsSection from './SettingsSection.vue'
import { t } from '@/i18n'
import type { AppLocale } from '@/i18n'

const { preference, setTheme } = useTheme()
const { canInstall, installed, isIos, install } = useInstallPrompt()
const { notify } = useToast()
const { locale, locales, setLocale } = useLocale()

const localeModel = computed<string>({
  get: () => locale.value,
  set: (value) => setLocale(value as AppLocale),
})

const THEMES: { value: ThemePreference; icon: typeof Sun }[] = [
  { value: 'system', icon: Monitor },
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
]

async function onInstall(): Promise<void> {
  const accepted = await install()
  if (accepted) notify(t('settings.appearance.installed2'))
}
</script>

<template>
  <SettingsSection
    id="aparencia"
    :title="$t('settings.appearance.title')"
    :description="$t('settings.appearance.description')"
  >
    <div class="space-y-6">
      <AppSelect
        v-model="localeModel"
        :label="$t('settings.appearance.language')"
        :options="locales"
        :hint="$t('settings.appearance.languageHint')"
      />

      <div>
        <p id="theme-label" class="mb-2 text-sm font-medium text-text-primary">
          {{ $t('settings.appearance.theme') }}
        </p>
        <div role="radiogroup" aria-labelledby="theme-label" class="grid grid-cols-3 gap-2">
          <button
            v-for="theme in THEMES"
            :key="theme.value"
            type="button"
            role="radio"
            :aria-checked="preference === theme.value"
            class="flex h-10 items-center justify-center gap-2 rounded-md border text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            :class="
              preference === theme.value
                ? 'border-primary bg-subtle font-medium text-text-primary'
                : 'border-border text-text-secondary hover:border-border-strong hover:bg-subtle'
            "
            @click="setTheme(theme.value)"
          >
            <component :is="theme.icon" class="size-4" aria-hidden="true" />
            {{ $t(`settings.appearance.themes.${theme.value}`) }}
          </button>
        </div>
        <p class="mt-1.5 text-xs text-text-secondary">{{ $t('settings.appearance.themeHint') }}</p>
      </div>

      <div class="border-t border-border pt-5">
        <p class="text-sm font-medium text-text-primary">{{ $t('settings.appearance.app') }}</p>

        <p v-if="installed" class="mt-1 flex items-center gap-2 text-sm text-text-secondary">
          <Smartphone class="size-4 shrink-0" aria-hidden="true" />
          {{ $t('settings.appearance.installed') }}
        </p>

        <template v-else-if="canInstall">
          <p class="mt-1 mb-3 text-sm text-text-secondary">
            {{ $t('settings.appearance.installHint') }}
          </p>
          <AppButton variant="outline" @click="onInstall">
            <Download class="size-4" aria-hidden="true" />
            {{ $t('settings.appearance.install') }}
          </AppButton>
        </template>

        <p v-else-if="isIos" class="mt-1 text-sm text-text-secondary">
          {{ $t('settings.appearance.iosBefore') }}
          <strong class="font-medium">{{ $t('settings.appearance.iosShare') }}</strong>
          {{ $t('settings.appearance.iosMiddle') }}
          <strong class="font-medium">{{ $t('settings.appearance.iosAdd') }}</strong
          >.
        </p>

        <p v-else class="mt-1 text-sm text-text-secondary">
          {{ $t('settings.appearance.generic') }}
        </p>
      </div>
    </div>
  </SettingsSection>
</template>
