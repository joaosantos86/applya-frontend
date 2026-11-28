<script setup lang="ts">
/**
 * Padrões aplicados a novos currículos e ao PDF: idioma, papel, contatos,
 * usuário do GitHub e nome do arquivo. Os campos de contato só preenchem
 * campos VAZIOS ao criar uma versão (o backend nunca sobrescreve o que já
 * está preenchido).
 */
import { computed, reactive, ref, watch } from 'vue'

import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useToast } from '@/composables/useToast'
import { isHttpUrl } from '@/lib/validation'
import type { PaperSize, ResumeLanguage } from '@/lib/api/settings'
import {
  GITHUB_PROFILE_PREFIX,
  githubProfileUrl,
  githubUserFromProfile,
  isValidGitHubUsername,
  normalizeGitHubUsername,
} from '@/lib/resume/githubImport'
import { buildPdfFilename, validatePdfFilenamePattern } from '@/lib/resume/pdfFilename'
import { useSettingsStore } from '@/stores/settings'

import SettingsSection from './SettingsSection.vue'
import { t } from '@/i18n'

const settings = useSettingsStore()
const { notify } = useToast()

const LANGUAGE_OPTIONS = computed(() => [
  { value: 'pt-BR', label: t('settings.resume.languages.pt-BR') },
  { value: 'en', label: t('settings.resume.languages.en') },
])
const PAPER_OPTIONS = computed(() => [
  { value: 'A4', label: t('settings.resume.papers.A4') },
  { value: 'Letter', label: t('settings.resume.papers.Letter') },
])

interface Draft {
  language: string
  paperSize: string
  linkedin: string
  /** Só o usuário (a URL completa é montada ao salvar). */
  github: string
  website: string
  githubUsername: string
  pdfPattern: string
}

function fromSettings(): Draft {
  const defaults = settings.resumeDefaults
  return {
    language: defaults.language,
    paperSize: defaults.paper_size,
    linkedin: defaults.contact.linkedin,
    github: githubUserFromProfile(defaults.contact.github),
    website: defaults.contact.website,
    githubUsername: defaults.github_username,
    pdfPattern: defaults.pdf_filename_pattern,
  }
}

const form: Draft = reactive(fromSettings())
const fieldErrors: Partial<Record<keyof Draft, string>> = reactive({})
const formError = ref<string | null>(null)
const saving = ref(false)

const dirty = computed(() => {
  const saved = fromSettings()
  return (Object.keys(saved) as (keyof Draft)[]).some((key) => saved[key] !== form[key])
})

// Quando as preferências chegam do servidor, atualiza o formulário (sem
// atropelar o que o usuário já começou a editar).
watch(
  () => settings.status,
  () => {
    if (!dirty.value) Object.assign(form, fromSettings())
  },
)

const filenamePreview = computed(() =>
  buildPdfFilename({
    pattern: form.pdfPattern,
    name: t('settings.resume.sampleName'),
    version: t('settings.resume.sampleVersion'),
  }),
)

function validate(): boolean {
  const next: Partial<Record<keyof Draft, string>> = {}

  for (const key of ['linkedin', 'website'] as const) {
    const value = form[key].trim()
    if (value && !isHttpUrl(value)) next[key] = t('settings.resume.urlError')
  }

  const githubUser = githubUserFromProfile(form.github)
  if (githubUser && !isValidGitHubUsername(githubUser)) {
    next.github = t('settings.resume.githubError')
  }

  const importUser = normalizeGitHubUsername(form.githubUsername)
  if (importUser && !isValidGitHubUsername(importUser)) {
    next.githubUsername = t('settings.resume.githubError')
  }

  const pattern = validatePdfFilenamePattern(form.pdfPattern)
  if (pattern) next.pdfPattern = pattern

  for (const key of Object.keys(form) as (keyof Draft)[]) fieldErrors[key] = next[key]
  return Object.keys(next).length === 0
}

async function onSubmit(): Promise<void> {
  if (saving.value || !dirty.value) return
  formError.value = null
  if (!validate()) return

  saving.value = true
  const result = await settings.update({
    resume_defaults: {
      language: form.language as ResumeLanguage,
      paper_size: form.paperSize as PaperSize,
      contact: {
        linkedin: form.linkedin.trim(),
        github: githubProfileUrl(form.github),
        website: form.website.trim(),
      },
      github_username: normalizeGitHubUsername(form.githubUsername),
      pdf_filename_pattern: form.pdfPattern.trim(),
    },
  })
  saving.value = false

  if (result.ok) {
    Object.assign(form, fromSettings())
    notify(t('settings.resume.saved'))
  } else {
    formError.value = result.error
    // A store desfez a mudança; mantém o formulário como o usuário digitou.
  }
}

function discard(): void {
  Object.assign(form, fromSettings())
  for (const key of Object.keys(fieldErrors) as (keyof Draft)[]) fieldErrors[key] = undefined
  formError.value = null
}
</script>

<template>
  <SettingsSection
    id="curriculo"
    :title="$t('settings.resume.title')"
    :description="$t('settings.resume.description')"
  >
    <form class="space-y-6" novalidate @submit.prevent="onSubmit">
      <FormAlert v-if="formError" variant="error" :message="formError" />

      <div class="grid gap-4 sm:grid-cols-2">
        <AppSelect
          v-model="form.language"
          :label="$t('settings.resume.language')"
          :options="LANGUAGE_OPTIONS"
          :disabled="saving"
        />
        <AppSelect
          v-model="form.paperSize"
          :label="$t('settings.resume.paper')"
          :options="PAPER_OPTIONS"
          :hint="$t('settings.resume.paperHint')"
          :disabled="saving"
        />
      </div>

      <fieldset class="space-y-4" :disabled="saving">
        <legend class="mb-1 text-sm font-medium text-text-primary">
          {{ $t('settings.resume.contacts') }}
        </legend>
        <p class="-mt-1 text-xs text-text-secondary">
          {{ $t('settings.resume.contactsHint') }}
        </p>

        <AppInput
          v-model="form.linkedin"
          :label="$t('settings.resume.linkedin')"
          type="url"
          :placeholder="$t('settings.resume.linkedinPlaceholder')"
          maxlength="200"
          :error="fieldErrors.linkedin"
          @input="fieldErrors.linkedin = undefined"
        />

        <AppInput
          v-model="form.github"
          :label="$t('settings.resume.github')"
          :prefix="GITHUB_PROFILE_PREFIX"
          :placeholder="$t('settings.resume.githubPlaceholder')"
          maxlength="39"
          autocapitalize="none"
          :error="fieldErrors.github"
          @input="fieldErrors.github = undefined"
        />

        <AppInput
          v-model="form.website"
          :label="$t('settings.resume.website')"
          type="url"
          :placeholder="$t('settings.resume.websitePlaceholder')"
          maxlength="200"
          :error="fieldErrors.website"
          @input="fieldErrors.website = undefined"
        />
      </fieldset>

      <AppInput
        v-model="form.githubUsername"
        :label="$t('settings.resume.importUser')"
        :placeholder="$t('settings.resume.githubPlaceholder')"
        maxlength="40"
        autocapitalize="none"
        :hint="$t('settings.resume.importUserHint')"
        :error="fieldErrors.githubUsername"
        :disabled="saving"
        @input="fieldErrors.githubUsername = undefined"
      />

      <AppInput
        v-model="form.pdfPattern"
        :label="$t('settings.resume.filename')"
        maxlength="100"
        autocapitalize="none"
        :hint="
          $t('settings.resume.filenameHint', {
            example: filenamePreview,
            nome: '{nome}',
            versao: '{versao}',
            data: '{data}',
          })
        "
        :error="fieldErrors.pdfPattern"
        :disabled="saving"
        @input="fieldErrors.pdfPattern = undefined"
      />

      <div class="flex justify-end gap-2">
        <AppButton v-if="dirty" variant="ghost" :disabled="saving" @click="discard">
          {{ $t('common.discard') }}
        </AppButton>
        <AppButton type="submit" :loading="saving" :disabled="!dirty">
          {{ saving ? $t('common.saving') : $t('settings.resume.save') }}
        </AppButton>
      </div>
    </form>
  </SettingsSection>
</template>
