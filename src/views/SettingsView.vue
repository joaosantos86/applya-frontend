<script setup lang="ts">
/**
 * Configurações.
 *
 * - Celular (< md): padrão lista → detalhe. `/settings` mostra a lista de
 *   categorias; `/settings/:section` mostra só aquela seção, com seta de voltar.
 * - Desktop (md+): todas as seções numa página, com navegação lateral que
 *   acompanha o scroll.
 *
 * O mesmo componente atende as duas rotas (as seções não são recriadas ao
 * navegar), e a visibilidade por breakpoint é só CSS.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { Component } from 'vue'
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  KeyRound,
  Palette,
  RefreshCcw,
  SlidersHorizontal,
  TriangleAlert,
  UserRound,
} from '@lucide/vue'

import ActiveDot from '@/components/ui/ActiveDot.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppWordmark from '@/components/ui/AppWordmark.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'
import ToastStack from '@/components/ui/ToastStack.vue'
import AccountSection from '@/components/settings/AccountSection.vue'
import AppearanceSection from '@/components/settings/AppearanceSection.vue'
import DangerZoneSection from '@/components/settings/DangerZoneSection.vue'
import EditorSection from '@/components/settings/EditorSection.vue'
import PasswordSection from '@/components/settings/PasswordSection.vue'
import ResumeDefaultsSection from '@/components/settings/ResumeDefaultsSection.vue'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { t } from '@/i18n'

const settings = useSettingsStore()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

interface NavSection {
  id: string
  icon: Component
  component: Component
  danger?: boolean
}

function sectionLabel(section: NavSection): string {
  return t(`settings.sections.${section.id}.label`)
}

function sectionDescription(section: NavSection): string {
  return t(`settings.sections.${section.id}.description`)
}

const SECTIONS: NavSection[] = [
  {
    id: 'conta',
    icon: UserRound,
    component: AccountSection,
  },
  {
    id: 'senha',
    icon: KeyRound,
    component: PasswordSection,
  },
  {
    id: 'curriculo',
    icon: FileText,
    component: ResumeDefaultsSection,
  },
  {
    id: 'editor',
    icon: SlidersHorizontal,
    component: EditorSection,
  },
  {
    id: 'aparencia',
    icon: Palette,
    component: AppearanceSection,
  },
  {
    id: 'perigo',
    icon: TriangleAlert,
    component: DangerZoneSection,
    danger: true,
  },
]

/** Seção aberta no celular (`undefined` = lista). Valor inválido volta à lista. */
const openSection = computed<NavSection | undefined>(() => {
  const param = route.params.section
  return typeof param === 'string' ? SECTIONS.find((item) => item.id === param) : undefined
})

watch(
  () => route.params.section,
  (param) => {
    if (param !== undefined && !openSection.value) void router.replace({ name: 'settings' })
  },
  { immediate: true },
)

// --- Desktop: seção atual acompanha o scroll ---------------------------------

const activeId = ref(SECTIONS[0]!.id)

/** Distância do topo (abaixo do cabeçalho fixo) em que a seção passa a valer como atual. */
const ACTIVE_OFFSET = 140
let frame = 0

function updateActive(): void {
  frame = 0
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
  if (atBottom) {
    activeId.value = SECTIONS[SECTIONS.length - 1]!.id
    return
  }
  let current = SECTIONS[0]!.id
  for (const section of SECTIONS) {
    const element = document.getElementById(section.id)
    if (element && element.getBoundingClientRect().top <= ACTIVE_OFFSET) current = section.id
  }
  activeId.value = current
}

function onScroll(): void {
  if (!frame) frame = requestAnimationFrame(updateActive)
}

function goTo(id: string): void {
  const element = document.getElementById(id)
  if (!element) return
  activeId.value = id
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

onMounted(() => {
  void settings.load()
  window.addEventListener('scroll', onScroll, { passive: true })
  updateActive()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  if (frame) cancelAnimationFrame(frame)
})

/** No celular só a seção aberta aparece; no desktop todas. */
function sectionClass(id: string): string {
  if (!openSection.value) return 'hidden md:block'
  return openSection.value.id === id ? '' : 'hidden md:block'
}
</script>

<template>
  <div class="min-h-dvh bg-background">
    <header
      class="sticky top-0 z-20 flex h-12 items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur-sm sm:px-6"
    >
      <!-- Celular: seta + título da tela atual -->
      <div class="flex min-w-0 items-center gap-1 md:hidden">
        <RouterLink
          :to="openSection ? { name: 'settings' } : { name: 'workspace' }"
          class="-ml-1 rounded-md p-2 text-text-secondary transition-colors hover:bg-subtle hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          :aria-label="openSection ? $t('settings.backToSettings') : $t('settings.backToResumes')"
        >
          <ArrowLeft class="size-5" aria-hidden="true" />
        </RouterLink>
        <div class="min-w-0 leading-tight">
          <p class="truncate text-sm font-semibold text-text-primary">
            {{ openSection ? sectionLabel(openSection) : $t('settings.title') }}
          </p>
          <p v-if="!openSection && auth.user" class="truncate text-xs text-text-muted">
            {{ auth.user.email }}
          </p>
        </div>
      </div>

      <!-- Desktop: link de volta -->
      <RouterLink
        :to="{ name: 'workspace' }"
        class="-ml-1 hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-text-secondary transition-colors hover:bg-subtle hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:inline-flex"
      >
        <ArrowLeft class="size-4" aria-hidden="true" />
        {{ $t('settings.backToResumes') }}
      </RouterLink>

      <div class="flex items-center gap-3">
        <ThemeToggle />
        <AppWordmark class="hidden md:inline-flex" />
      </div>
    </header>

    <div class="mx-auto flex max-w-4xl gap-10 px-4 py-6 sm:px-6 md:py-8">
      <!-- Desktop: navegação lateral -->
      <nav
        class="sticky top-20 hidden h-fit w-44 shrink-0 md:block"
        :aria-label="$t('settings.sectionsAria')"
      >
        <ul class="space-y-0.5">
          <li v-for="section in SECTIONS" :key="section.id">
            <a
              :href="`#${section.id}`"
              class="group flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
              :class="
                activeId === section.id
                  ? 'bg-subtle font-medium text-text-primary'
                  : section.danger
                    ? 'text-text-secondary hover:bg-error/5 hover:text-error'
                    : 'text-text-secondary hover:bg-subtle hover:text-text-primary'
              "
              :aria-current="activeId === section.id ? 'location' : undefined"
              @click.prevent="goTo(section.id)"
            >
              <component
                :is="section.icon"
                class="size-4 shrink-0"
                :class="
                  section.danger && activeId !== section.id
                    ? 'text-error/70'
                    : activeId === section.id
                      ? 'text-text-primary'
                      : 'text-text-muted'
                "
                aria-hidden="true"
              />
              <span class="flex-1 truncate">{{ sectionLabel(section) }}</span>
              <ActiveDot v-if="activeId === section.id" />
            </a>
          </li>
        </ul>
      </nav>

      <main class="min-w-0 flex-1">
        <h1 class="hidden font-serif text-2xl font-semibold text-text-primary md:block">
          {{ $t('settings.title') }}
        </h1>

        <div v-if="settings.status === 'error'" class="mb-2 space-y-3 md:mt-4">
          <FormAlert variant="error" :message="$t('settings.loadError')" />
          <AppButton variant="outline" size="sm" @click="settings.load(true)">
            <RefreshCcw class="size-4" aria-hidden="true" />
            {{ $t('common.tryAgain') }}
          </AppButton>
        </div>

        <!-- Celular: lista de categorias (some ao abrir uma seção) -->
        <nav v-if="!openSection" class="md:hidden" :aria-label="$t('settings.categoriesAria')">
          <ul class="-mx-4 divide-y divide-border border-y border-border sm:-mx-6">
            <li v-for="section in SECTIONS" :key="section.id">
              <RouterLink
                :to="{ name: 'settings', params: { section: section.id } }"
                class="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-subtle sm:px-6"
              >
                <span
                  class="flex size-9 shrink-0 items-center justify-center rounded-lg border"
                  :class="
                    section.danger
                      ? 'border-error/30 bg-error/5 text-error'
                      : 'border-border bg-surface text-text-secondary'
                  "
                >
                  <component :is="section.icon" class="size-4" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1">
                  <span
                    class="block truncate text-sm font-medium"
                    :class="section.danger ? 'text-error' : 'text-text-primary'"
                  >
                    {{ sectionLabel(section) }}
                  </span>
                  <span class="block truncate text-xs text-text-secondary">
                    {{ sectionDescription(section) }}
                  </span>
                </span>
                <ChevronRight class="size-4 shrink-0 text-text-muted" aria-hidden="true" />
              </RouterLink>
            </li>
          </ul>
        </nav>

        <!-- Seções: todas no desktop; só a aberta no celular -->
        <div :class="openSection ? '' : 'hidden md:block'">
          <div v-for="section in SECTIONS" :key="section.id" :class="sectionClass(section.id)">
            <component :is="section.component" />
          </div>
        </div>
      </main>
    </div>

    <ToastStack />
  </div>
</template>
