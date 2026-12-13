<script setup lang="ts">
import { QInput } from 'quasar';

defineProps<{
  id: string;
  label: string;
  type?: 'text' | 'email' | 'search';
  placeholder?: string;
  autocomplete?: string;
  maxlength?: number;
  required?: boolean;
}>();

const value = defineModel<string>({ required: true });
</script>

<template>
  <div class="field shared-text-field">
    <label :for="id">{{ label }}</label>
    <QInput
      :for="id"
      :model-value="value"
      :type="type ?? 'text'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :maxlength="maxlength"
      :required="required"
      dense
      outlined
      hide-bottom-space
      @update:model-value="value = String($event ?? '')"
    />
  </div>
</template>
