<template>
  <div class="auth-password-field">
    <label :for="id">{{ label }}</label>
    <div class="password-input-wrapper">
      <q-icon name="lock_outline" size="18px" class="password-icon" aria-hidden="true" />
      <input
        :id="id"
        v-model="value"
        :name="id"
        :type="visible ? 'text' : 'password'"
        :autocomplete="autocomplete"
        :disabled="disabled"
        required
        maxlength="256"
        :aria-invalid="Boolean(error)"
        :aria-describedby="error || hint ? id + '-help' : undefined"
        placeholder="••••••••"
      />
      <button
        type="button"
        :aria-label="t('auth.togglePassword')"
        :aria-controls="id"
        :aria-pressed="visible"
        :disabled="disabled"
        @click="visible = !visible"
      >
        <q-icon :name="visible ? 'visibility' : 'visibility_off'" size="18px" aria-hidden="true" />
      </button>
    </div>
    <p
      v-if="error || hint"
      :id="id + '-help'"
      :class="{ 'field-error': error }"
      :role="error ? 'alert' : undefined"
    >
      {{ error || hint }}
    </p>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

withDefaults(
  defineProps<{
    id: string;
    label: string;
    autocomplete?: 'current-password' | 'new-password';
    error?: string | undefined;
    hint?: string;
    disabled?: boolean;
  }>(),
  { autocomplete: 'current-password' },
);
const value = defineModel<string>({ required: true });
const visible = ref(false);
const { t } = useI18n();
</script>
<style scoped lang="scss">
.auth-password-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
label {
  padding-left: 0.2rem;
  font-size: 0.8rem;
  line-height: 1.2;
  font-weight: 500;
  color: var(--app-text);
}
.password-input-wrapper {
  position: relative;
  height: var(--login-field-height, 44px);
  width: 100%;
}
input {
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 0 44px 1px 40px;
  border-radius: var(--radius-control, 8px);
  border: 1px solid var(--app-border-strong);
  background: var(--app-input);
  color: var(--app-text);
  font-family: inherit;
  font-size: 0.9rem;
  outline: none;
  &::placeholder {
    color: var(--app-text-disabled);
  }
  &:focus-visible {
    border-color: var(--button-primary);
    outline: 2px solid var(--button-primary);
    outline-offset: 1px;
  }
  &[aria-invalid='true'] {
    border-color: var(--q-negative);
  }
}
.password-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--app-text-secondary);
  pointer-events: none;
}
button {
  position: absolute;
  right: 1px;
  inset-block: 1px;
  width: 42px;
  height: auto;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: var(--radius-control, 8px);
  background: transparent;
  color: var(--app-text-secondary);
  cursor: pointer;
  &:focus-visible {
    outline: 2px solid var(--button-primary);
  }
}
p {
  margin: 0;
  padding-left: 0.2rem;
  font-size: 0.8rem;
  color: var(--app-text-secondary);
}
.field-error {
  color: var(--q-negative);
}
</style>
