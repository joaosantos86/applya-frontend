<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { ArrowLeft } from '@lucide/vue'

import AppButton from '@/components/ui/AppButton.vue'
import AppWordmark from '@/components/ui/AppWordmark.vue'
import LanguageSwitch from '@/components/ui/LanguageSwitch.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'

const router = useRouter()

/** Volta uma página se houver histórico; senão vai para o início. */
function goBack(): void {
  if (window.history.length > 1) router.back()
  else void router.push({ name: 'workspace' })
}
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-background">
    <header class="flex h-12 items-center justify-between px-4 sm:px-6">
      <RouterLink
        :to="{ name: 'workspace' }"
        class="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        :aria-label="$t('common.notFound.homeAria')"
      >
        <AppWordmark />
      </RouterLink>
      <div class="flex items-center gap-2">
        <LanguageSwitch />
        <ThemeToggle />
      </div>
    </header>

    <main class="flex flex-1 items-center justify-center px-6 pb-16">
      <div class="w-full max-w-md text-center">
        <p
          class="font-serif text-7xl font-semibold tracking-tight text-text-primary"
          aria-hidden="true"
        >
          404<span class="text-accent">.</span>
        </p>

        <h1 class="mt-4 text-xl font-semibold text-text-primary">
          {{ $t('common.notFound.title') }}
        </h1>
        <p class="mt-2 text-sm text-text-secondary">
          {{ $t('common.notFound.description') }}
        </p>

        <div class="mt-8 flex flex-col-reverse items-stretch justify-center gap-2 sm:flex-row">
          <AppButton variant="ghost" @click="goBack">
            <ArrowLeft class="size-4" aria-hidden="true" />
            {{ $t('common.back') }}
          </AppButton>
          <RouterLink
            :to="{ name: 'workspace' }"
            class="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-on-primary shadow-xs transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            {{ $t('common.notFound.home') }}
          </RouterLink>
        </div>
      </div>
    </main>
  </div>
</template>
