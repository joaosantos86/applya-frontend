<script setup lang="ts">
/**
 * Select personalizado (listbox acessível), mesma API do <select> nativo:
 * `v-model`, `options`, `placeholder`, `hint`, `error`, `disabled`.
 *
 * Teclado: Enter/Espaço/↓/↑ abrem; ↑/↓ navegam; Home/End vão às pontas;
 * Enter/Espaço escolhem; Esc fecha; Tab fecha; digitar salta para a opção
 * que começa com as letras. Clicar fora fecha.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'

interface SelectOption {
  value: string
  label: string
}

const props = withDefaults(
  defineProps<{
    label: string
    options: SelectOption[]
    hint?: string
    error?: string
    placeholder?: string
    disabled?: boolean
    required?: boolean
  }>(),
  {
    hint: undefined,
    error: undefined,
    placeholder: undefined,
    disabled: false,
    required: false,
  },
)

const model = defineModel<string>({ required: true })

const fallbackId = useId()
const selectId = `select-${fallbackId}`
const listId = `${selectId}-list`
const errorId = `${selectId}-error`
const hintId = `${selectId}-hint`

const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const list = ref<HTMLElement | null>(null)

const open = ref(false)
const activeIndex = ref(-1)
/** Abre para cima quando não há espaço embaixo. */
const dropUp = ref(false)

const describedBy = computed(() => {
  if (props.error) return errorId
  if (props.hint) return hintId
  return undefined
})

const selected = computed(() => props.options.find((option) => option.value === model.value))

function optionId(index: number): string {
  return `${selectId}-option-${index}`
}

function openList(): void {
  if (props.disabled || open.value) return
  const index = props.options.findIndex((option) => option.value === model.value)
  activeIndex.value = index === -1 ? 0 : index
  open.value = true
}

function closeList(focusTrigger = false): void {
  open.value = false
  typed = ''
  if (focusTrigger) trigger.value?.focus()
}

function choose(index: number): void {
  const option = props.options[index]
  if (!option) return
  model.value = option.value
  closeList(true)
}

function move(delta: number): void {
  const count = props.options.length
  if (!count) return
  activeIndex.value = (activeIndex.value + delta + count) % count
}

let typed = ''
let typedTimer: ReturnType<typeof setTimeout> | null = null

function typeahead(char: string): void {
  typed += char.toLowerCase()
  if (typedTimer) clearTimeout(typedTimer)
  typedTimer = setTimeout(() => (typed = ''), 600)

  const count = props.options.length
  for (let step = 0; step < count; step++) {
    // Letra repetida percorre as opções; texto longo busca pelo prefixo.
    const start = typed.length === 1 ? activeIndex.value + 1 : activeIndex.value
    const index = (start + step + count) % count
    if (props.options[index]?.label.toLowerCase().startsWith(typed)) {
      if (!open.value) openList()
      activeIndex.value = index
      return
    }
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (props.disabled) return

  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      if (!open.value) openList()
      else move(1)
      break
    case 'ArrowUp':
      event.preventDefault()
      if (!open.value) openList()
      else move(-1)
      break
    case 'Home':
      if (open.value) {
        event.preventDefault()
        activeIndex.value = 0
      }
      break
    case 'End':
      if (open.value) {
        event.preventDefault()
        activeIndex.value = props.options.length - 1
      }
      break
    case 'Enter':
    case ' ':
      event.preventDefault()
      if (!open.value) openList()
      else choose(activeIndex.value)
      break
    case 'Escape':
      if (open.value) {
        event.preventDefault()
        event.stopPropagation()
        closeList(true)
      }
      break
    case 'Tab':
      closeList()
      break
    default:
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        typeahead(event.key)
      }
  }
}

function onPointerDown(event: PointerEvent): void {
  if (open.value && root.value && !root.value.contains(event.target as Node)) closeList()
}

onMounted(() => document.addEventListener('pointerdown', onPointerDown))
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
  if (typedTimer) clearTimeout(typedTimer)
})

// Ao abrir: decide se abre para baixo ou para cima e mantém a opção ativa visível.
watch(open, async (isOpen) => {
  if (!isOpen) return
  await nextTick()
  const box = trigger.value?.getBoundingClientRect()
  const height = list.value?.offsetHeight ?? 0
  dropUp.value = !!box && box.bottom + height + 8 > window.innerHeight && box.top > height + 8
  scrollActiveIntoView()
})

watch(activeIndex, () => {
  if (open.value) void nextTick(scrollActiveIntoView)
})

function scrollActiveIntoView(): void {
  document.getElementById(optionId(activeIndex.value))?.scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <div ref="root">
    <label
      :id="`${selectId}-label`"
      :for="selectId"
      class="mb-1.5 block text-sm font-medium text-text-primary"
    >
      {{ label }}
    </label>

    <div class="relative">
      <button
        :id="selectId"
        ref="trigger"
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        :aria-expanded="open"
        :aria-controls="listId"
        :aria-labelledby="`${selectId}-label`"
        :aria-activedescendant="open && activeIndex >= 0 ? optionId(activeIndex) : undefined"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="describedBy"
        :aria-required="required || undefined"
        :disabled="disabled"
        class="flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-surface px-3 text-left text-sm shadow-xs transition-colors duration-150 hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        :class="[error ? 'border-error' : 'border-border', open ? 'border-border-strong' : '']"
        @click="open ? closeList() : openList()"
        @keydown="onKeydown"
      >
        <span class="truncate" :class="selected ? 'text-text-primary' : 'text-text-muted/70'">
          {{ selected?.label ?? placeholder ?? '' }}
        </span>
        <ChevronDown
          class="size-4 shrink-0 text-text-muted transition-transform duration-150 motion-reduce:transition-none"
          :class="open ? 'rotate-180' : ''"
          aria-hidden="true"
        />
      </button>

      <Transition
        enter-active-class="transition duration-100 ease-out motion-reduce:transition-none"
        enter-from-class="opacity-0 scale-[0.98]"
        leave-active-class="transition duration-75 ease-in motion-reduce:transition-none"
        leave-to-class="opacity-0"
      >
        <ul
          v-show="open"
          :id="listId"
          ref="list"
          role="listbox"
          :aria-labelledby="`${selectId}-label`"
          tabindex="-1"
          class="absolute left-0 z-30 max-h-60 w-full overflow-y-auto rounded-md border border-border bg-surface p-1 shadow-lg"
          :class="dropUp ? 'bottom-full mb-1 origin-bottom' : 'top-full mt-1 origin-top'"
        >
          <li
            v-for="(option, index) in options"
            :id="optionId(index)"
            :key="option.value"
            role="option"
            :aria-selected="option.value === model"
            class="flex cursor-pointer items-center justify-between gap-2 rounded px-2.5 py-2 text-sm text-text-primary"
            :class="[
              index === activeIndex ? 'bg-subtle' : '',
              option.value === model ? 'font-medium' : '',
            ]"
            @pointerenter="activeIndex = index"
            @pointerdown.prevent
            @click="choose(index)"
          >
            <span class="truncate">{{ option.label }}</span>
            <Check
              v-if="option.value === model"
              class="size-4 shrink-0 text-text-primary"
              aria-hidden="true"
            />
          </li>
        </ul>
      </Transition>
    </div>

    <p v-if="error" :id="errorId" class="mt-1.5 text-sm text-error">{{ error }}</p>
    <p v-else-if="hint" :id="hintId" class="mt-1.5 text-xs text-text-secondary">{{ hint }}</p>
  </div>
</template>
