<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { Plus, Trash2 } from '@lucide/vue'

import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import SectionCard from './SectionCard.vue'
import { useResumesStore } from '@/stores/resumes'
import { LANGUAGE_PROFICIENCIES } from '@/lib/resume/types'
import { t } from '@/i18n'

const store = useResumesStore()
const { selectedResume: resume } = storeToRefs(store)

const proficiencyOptions = computed(() =>
  LANGUAGE_PROFICIENCIES.map((proficiency) => ({
    value: proficiency,
    label: t(`editor.languages.levels.${proficiency}`),
  })),
)
</script>

<template>
  <SectionCard
    id="resume-section-languages"
    :title="$t('editor.languages.title')"
    :description="$t('editor.languages.description')"
    :badge="resume.languages.length"
  >
    <div class="space-y-3">
      <div
        v-for="language in resume.languages"
        :key="language.id"
        class="grid items-end gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-[1fr_1fr_auto]"
      >
        <AppInput
          v-model="language.name"
          :label="$t('editor.languages.language')"
          :placeholder="$t('editor.languages.languagePlaceholder')"
        />
        <AppSelect
          v-model="language.proficiency"
          :label="$t('editor.languages.proficiency')"
          :options="proficiencyOptions"
        />

        <button
          type="button"
          class="inline-flex size-9 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-error/10 hover:text-error focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          :aria-label="
            $t('editor.languages.removeAria', {
              name: language.name || $t('editor.languages.unnamed'),
            })
          "
          @click="store.removeLanguage(language.id)"
        >
          <Trash2 class="size-4" aria-hidden="true" />
        </button>
      </div>

      <p v-if="!resume.languages.length" class="text-sm text-text-secondary">
        {{ $t('editor.languages.empty') }}
      </p>

      <AppButton variant="outline" size="sm" @click="store.addLanguage()">
        <Plus class="size-4" aria-hidden="true" />
        {{ $t('editor.languages.add') }}
      </AppButton>
    </div>
  </SectionCard>
</template>
