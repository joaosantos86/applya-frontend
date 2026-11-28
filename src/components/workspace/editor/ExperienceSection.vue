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
    id="resume-section-experience"
    :title="$t('editor.experience.title')"
    :description="$t('editor.experience.description')"
    :badge="resume.experiences.length"
  >
    <div class="space-y-4">
      <EditorItemCard
        v-for="experience in resume.experiences"
        :key="experience.id"
        :title="experience.company || $t('editor.experience.newItem')"
        :subtitle="experience.role || $t('editor.experience.noRole')"
        :remove-label="
          $t('editor.experience.removeAria', {
            name: experience.company || $t('editor.experience.removeNew'),
          })
        "
        @remove="store.removeExperience(experience.id)"
      >
        <div class="grid gap-4 sm:grid-cols-2">
          <AppInput
            v-model="experience.company"
            :label="$t('editor.experience.company')"
            :placeholder="$t('editor.experience.companyPlaceholder')"
          />
          <AppInput
            v-model="experience.role"
            :label="$t('editor.experience.role')"
            :placeholder="$t('editor.experience.rolePlaceholder')"
          />
          <div class="sm:col-span-2">
            <AppInput
              v-model="experience.location"
              :label="$t('editor.experience.location')"
              :placeholder="$t('editor.experience.locationPlaceholder')"
            />
          </div>

          <div class="grid grid-cols-2 gap-4 sm:col-span-2">
            <AppInput
              v-model="experience.startDate"
              :label="$t('editor.experience.start')"
              type="month"
            />
            <AppInput
              v-model="experience.endDate"
              :label="$t('editor.experience.end')"
              type="month"
              :disabled="experience.current"
            />
          </div>

          <label class="flex items-center gap-2 text-sm text-text-primary sm:col-span-2">
            <input
              v-model="experience.current"
              type="checkbox"
              class="size-4 rounded border-border accent-primary"
            />
            {{ $t('editor.experience.current') }}
          </label>
        </div>

        <div class="mt-4">
          <AppTextarea
            v-model="experience.description"
            :label="$t('editor.experience.description2')"
            :rows="4"
            :placeholder="$t('editor.experience.descriptionPlaceholder')"
            :hint="$t('editor.experience.descriptionHint')"
          />
        </div>
      </EditorItemCard>

      <p v-if="!resume.experiences.length" class="text-sm text-text-secondary">
        {{ $t('editor.experience.empty') }}
      </p>

      <AppButton variant="outline" size="sm" @click="store.addExperience()">
        <Plus class="size-4" aria-hidden="true" />
        {{ $t('editor.experience.add') }}
      </AppButton>
    </div>
  </SectionCard>
</template>
