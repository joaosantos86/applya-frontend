<script setup lang="ts">
import { useId } from 'vue'

withDefaults(
  defineProps<{
    label: string
    /** Texto auxiliar abaixo do rótulo. */
    description?: string
    disabled?: boolean
  }>(),
  { description: undefined, disabled: false },
)

const model = defineModel<boolean>({ required: true })

const id = useId()
const labelId = `switch-label-${id}`
const descriptionId = `switch-description-${id}`
</script>

<template>
  <div class="flex items-start justify-between gap-4 py-3">
    <div class="min-w-0">
      <p :id="labelId" class="text-sm font-medium text-text-primary">{{ label }}</p>
      <p v-if="description" :id="descriptionId" class="mt-0.5 text-xs text-text-secondary">
        {{ description }}
      </p>
    </div>

    <button
      type="button"
      role="switch"
      :aria-checked="model"
      :aria-labelledby="labelId"
      :aria-describedby="description ? descriptionId : undefined"
      :disabled="disabled"
      class="relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
      :class="model ? 'border-primary bg-primary' : 'border-border-strong bg-subtle'"
      @click="model = !model"
    >
      <span
        class="pointer-events-none block size-3.5 rounded-full shadow-xs transition-transform duration-150 motion-reduce:transition-none"
        :class="model ? 'translate-x-[18px] bg-on-primary' : 'translate-x-[3px] bg-text-muted'"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
