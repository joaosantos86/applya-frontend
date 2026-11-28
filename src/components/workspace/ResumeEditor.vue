<script setup lang="ts">
/**
 * Editor do currículo em etapas: uma seção por vez, com navegação numerada
 * no topo e "Anterior"/"Próximo" no rodapé. A etapa atual é mantida ao trocar
 * de currículo (o componente não é recriado).
 */
import { computed, ref, watch } from 'vue'
import type { Component } from 'vue'
import { Check, ChevronLeft, ChevronRight } from '@lucide/vue'

import AppButton from '@/components/ui/AppButton.vue'
import EducationSection from './editor/EducationSection.vue'
import ExperienceSection from './editor/ExperienceSection.vue'
import LanguagesSection from './editor/LanguagesSection.vue'
import PersonalSection from './editor/PersonalSection.vue'
import ProjectsSection from './editor/ProjectsSection.vue'
import SkillsSection from './editor/SkillsSection.vue'
import SummarySection from './editor/SummarySection.vue'
import { useResumesStore } from '@/stores/resumes'
import { useSettingsStore } from '@/stores/settings'
import { t } from '@/i18n'

interface EditorStep {
  id: string
  component: Component
}

/** Rótulo da etapa no idioma atual. */
function stepLabel(step: EditorStep): string {
  return t(`editor.steps.${step.id}`)
}

const steps: EditorStep[] = [
  { id: 'personal', component: PersonalSection },
  { id: 'summary', component: SummarySection },
  { id: 'experience', component: ExperienceSection },
  { id: 'education', component: EducationSection },
  { id: 'skills', component: SkillsSection },
  { id: 'projects', component: ProjectsSection },
  { id: 'languages', component: LanguagesSection },
]

const store = useResumesStore()
const settings = useSettingsStore()
const root = ref<HTMLElement | null>(null)

/** Etapas com conteúdo, marcadas com ✓ na navegação (indicador de progresso). */
const filled = computed<Record<string, boolean>>(() => {
  const resume = store.selectedResume
  const personal = resume.personal
  return {
    personal: [personal.fullName, personal.headline, personal.email].some((v) => v.trim()),
    summary: resume.summary.trim().length > 0,
    experience: resume.experiences.length > 0,
    education: resume.education.length > 0,
    skills: resume.skills.length > 0,
    projects: resume.projects.length > 0,
    languages: resume.languages.length > 0,
  }
})
const currentIndex = ref(0)

/** Posição da etapa salva nas preferências (ou -1 se não houver/for inválida). */
function savedStepIndex(): number {
  return steps.findIndex((step) => step.id === settings.editor.last_step)
}

// Abre na última etapa usada, se a preferência estiver ligada. As preferências
// podem chegar depois da primeira renderização, então só aplica até o usuário
// navegar por conta própria.
let userNavigated = false
function restoreStep(): void {
  if (userNavigated || !settings.editor.open_last_step) return
  const index = savedStepIndex()
  if (index !== -1) currentIndex.value = index
}
restoreStep()
watch(() => [settings.editor.open_last_step, settings.editor.last_step], restoreStep)

const current = computed(() => steps[currentIndex.value] ?? steps[0]!)
const previous = computed(() => steps[currentIndex.value - 1])
const next = computed(() => steps[currentIndex.value + 1])

function goTo(index: number): void {
  if (index < 0 || index >= steps.length || index === currentIndex.value) return
  userNavigated = true
  currentIndex.value = index
  if (settings.editor.open_last_step) {
    void settings.update({ editor: { last_step: steps[index]!.id } })
  }
  // Volta ao topo do painel do editor ao trocar de etapa.
  // Rola só o painel (não scrollIntoView, que também rolava o layout externo
  // e escondia o cabeçalho no mobile).
  const panel = root.value?.parentElement
  panel?.scrollTo?.({ top: 0 })
}
</script>

<template>
  <div ref="root" @input="store.touch()" @change="store.touch()">
    <!-- Com pouco espaço (container < 50rem), as etapas inativas mostram só o
         número; o nome continua no tooltip e para leitores de tela. -->
    <nav
      class="@container sticky top-0 z-10 border-b border-border bg-surface/95 px-4 backdrop-blur-sm sm:px-8"
      :aria-label="$t('editor.navAria')"
    >
      <ol class="mx-auto flex w-fit max-w-full gap-4 overflow-x-auto [scrollbar-width:none]">
        <li v-for="(step, index) in steps" :key="step.id" class="shrink-0">
          <button
            type="button"
            class="-mb-px inline-flex h-11 items-center gap-2 border-b-2 text-sm transition-colors duration-150 focus-visible:outline-offset-0 motion-reduce:transition-none"
            :class="
              index === currentIndex
                ? 'border-text-primary font-medium text-text-primary'
                : 'border-transparent text-text-muted hover:text-text-primary'
            "
            :aria-current="index === currentIndex ? 'step' : undefined"
            :title="stepLabel(step)"
            @click="goTo(index)"
          >
            <span
              class="flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium tabular-nums"
              :class="
                index === currentIndex
                  ? 'bg-primary text-on-primary'
                  : filled[step.id]
                    ? 'bg-subtle text-text-primary'
                    : 'border border-border-strong text-text-muted'
              "
              aria-hidden="true"
            >
              <Check v-if="index !== currentIndex && filled[step.id]" class="size-3" />
              <template v-else>{{ index + 1 }}</template>
            </span>
            <span :class="index === currentIndex ? '' : 'sr-only @min-[50rem]:not-sr-only'">
              {{ stepLabel(step) }}
            </span>
            <span v-if="filled[step.id]" class="sr-only">{{ $t('editor.filledSr') }}</span>
          </button>
        </li>
      </ol>
    </nav>

    <div class="mx-auto max-w-2xl px-4 pb-10 sm:px-8">
      <component :is="current.component" />

      <footer class="flex items-center justify-between gap-3 border-t border-border pt-6">
        <AppButton v-if="previous" variant="ghost" size="sm" @click="goTo(currentIndex - 1)">
          <ChevronLeft class="size-4" aria-hidden="true" />
          {{ stepLabel(previous) }}
        </AppButton>
        <span v-else />

        <p class="text-xs text-text-muted tabular-nums">
          {{ $t('editor.stepOf', { current: currentIndex + 1, total: steps.length }) }}
        </p>

        <AppButton v-if="next" variant="outline" size="sm" @click="goTo(currentIndex + 1)">
          {{ stepLabel(next) }}
          <ChevronRight class="size-4" aria-hidden="true" />
        </AppButton>
        <span v-else />
      </footer>
    </div>
  </div>
</template>
