<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'

import AppTextarea from '@/components/ui/AppTextarea.vue'
import SectionCard from './SectionCard.vue'
import { useResumesStore } from '@/stores/resumes'

const store = useResumesStore()
const { selectedResume: resume } = storeToRefs(store)

const characters = computed(() => resume.value.summary.length)
</script>

<template>
  <SectionCard
    id="resume-section-summary"
    :title="$t('editor.summary.title')"
    :description="$t('editor.summary.description')"
  >
    <AppTextarea
      v-model="resume.summary"
      :label="$t('editor.summary.label')"
      :rows="6"
      :placeholder="$t('editor.summary.placeholder')"
      :hint="$t('editor.summary.hint')"
    />

    <p class="mt-2 text-right text-xs text-text-muted tabular-nums" aria-hidden="true">
      {{ characters }} caracteres
    </p>
  </SectionCard>
</template>
