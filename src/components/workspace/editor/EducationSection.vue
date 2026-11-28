<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { Plus } from '@lucide/vue'

import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import EditorItemCard from './EditorItemCard.vue'
import SectionCard from './SectionCard.vue'
import { useResumesStore } from '@/stores/resumes'

const store = useResumesStore()
const { selectedResume: resume } = storeToRefs(store)
</script>

<template>
  <SectionCard
    id="resume-section-education"
    :title="$t('editor.education.title')"
    :description="$t('editor.education.description')"
    :badge="resume.education.length"
  >
    <div class="space-y-4">
      <EditorItemCard
        v-for="education in resume.education"
        :key="education.id"
        :title="education.institution || $t('editor.education.newItem')"
        :subtitle="education.course || $t('editor.education.noCourse')"
        :remove-label="
          $t('editor.education.removeAria', {
            name: education.institution || $t('editor.education.removeNew'),
          })
        "
        @remove="store.removeEducation(education.id)"
      >
        <div class="grid gap-4 sm:grid-cols-2">
          <AppInput
            v-model="education.institution"
            :label="$t('editor.education.institution')"
            :placeholder="$t('editor.education.institutionPlaceholder')"
          />
          <AppInput
            v-model="education.course"
            :label="$t('editor.education.course')"
            :placeholder="$t('editor.education.coursePlaceholder')"
          />
          <AppInput
            v-model="education.degree"
            :label="$t('editor.education.degree')"
            :placeholder="$t('editor.education.degreePlaceholder')"
          />
          <div class="grid grid-cols-2 gap-4">
            <AppInput
              v-model="education.startDate"
              :label="$t('editor.education.start')"
              type="month"
            />
            <AppInput
              v-model="education.endDate"
              :label="$t('editor.education.end')"
              type="month"
            />
          </div>
        </div>

        <div class="mt-4">
          <AppTextarea
            v-model="education.description"
            :label="$t('editor.education.description2')"
            :rows="3"
            :placeholder="$t('editor.education.descriptionPlaceholder')"
          />
        </div>
      </EditorItemCard>

      <p v-if="!resume.education.length" class="text-sm text-text-secondary">
        {{ $t('editor.education.empty') }}
      </p>

      <AppButton variant="outline" size="sm" @click="store.addEducation()">
        <Plus class="size-4" aria-hidden="true" />
        {{ $t('editor.education.add') }}
      </AppButton>
    </div>
  </SectionCard>
</template>
