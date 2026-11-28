<script setup lang="ts">
import { computed } from 'vue'

import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import EditorItemCard from './EditorItemCard.vue'
import TagsInput from './TagsInput.vue'
import { useResumesStore } from '@/stores/resumes'

const props = defineProps<{ projectId: string }>()

const store = useResumesStore()

const project = computed(() =>
  store.selectedResume.projects.find((item) => item.id === props.projectId)!,
)

function onTechnologiesChange() {
  store.touch()
}
</script>

<template>
  <EditorItemCard
    :title="project.name || $t('editor.projects.newItem')"
    :subtitle="project.technologies.join(' · ') || $t('editor.projects.noTech')"
    :remove-label="
      $t('editor.projects.removeAria', { name: project.name || $t('editor.projects.removeNew') })
    "
    @remove="store.removeProject(project.id)"
  >
    <div class="grid gap-4 sm:grid-cols-2">
      <AppInput
        v-model="project.name"
        :label="$t('editor.projects.name')"
        :placeholder="$t('editor.projects.namePlaceholder')"
      />
      <AppInput
        v-model="project.url"
        :label="$t('editor.projects.url')"
        :placeholder="$t('editor.projects.urlPlaceholder')"
      />
      <AppInput
        v-model="project.repository"
        :label="$t('editor.projects.repository')"
        :placeholder="$t('editor.projects.repositoryPlaceholder')"
      />
    </div>

    <div class="mt-4 space-y-4">
      <TagsInput
        v-model="project.technologies"
        :label="$t('editor.projects.technologies')"
        :placeholder="$t('editor.projects.technologiesPlaceholder')"
        @change="onTechnologiesChange"
      />

      <AppTextarea
        v-model="project.description"
        :label="$t('editor.projects.description2')"
        :rows="3"
        :placeholder="$t('editor.projects.descriptionPlaceholder')"
      />
    </div>
  </EditorItemCard>
</template>
