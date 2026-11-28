<script setup lang="ts">
/** Alternador compacto de idioma (PT | EN), usado nas telas de autenticação. */
import { useLocale } from '@/composables/useLocale'

const { locale, locales, setLocale } = useLocale()

const SHORT: Record<string, string> = { 'pt-BR': 'PT', en: 'EN' }
</script>

<template>
  <div
    role="group"
    :aria-label="$t('settings.appearance.language')"
    class="inline-flex items-center rounded-md border border-border p-0.5 text-xs"
  >
    <button
      v-for="item in locales"
      :key="item.value"
      type="button"
      :lang="item.value"
      :aria-pressed="locale === item.value"
      :title="item.label"
      class="rounded px-2 py-1 font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring motion-reduce:transition-none"
      :class="
        locale === item.value
          ? 'bg-subtle text-text-primary'
          : 'text-text-muted hover:text-text-primary'
      "
      @click="setLocale(item.value)"
    >
      {{ SHORT[item.value] }}
    </button>
  </div>
</template>
