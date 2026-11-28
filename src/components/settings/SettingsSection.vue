<script setup lang="ts">
withDefaults(
  defineProps<{
    id: string
    title: string
    description?: string
    /** Destaca a seção como irreversível (zona de perigo). */
    danger?: boolean
  }>(),
  { description: undefined, danger: false },
)
</script>

<template>
  <section :id="id" class="scroll-mt-20 py-6 md:py-8" :aria-labelledby="`${id}-title`">
    <header class="mb-5">
      <h2
        :id="`${id}-title`"
        class="text-base font-semibold"
        :class="danger ? 'text-error' : 'text-text-primary'"
      >
        {{ title }}
      </h2>
      <p v-if="description" class="mt-1 text-sm text-text-secondary">{{ description }}</p>
    </header>

    <div
      class="rounded-lg border bg-surface p-5"
      :class="danger ? 'border-error/30' : 'border-border'"
    >
      <slot />
    </div>
  </section>
</template>
