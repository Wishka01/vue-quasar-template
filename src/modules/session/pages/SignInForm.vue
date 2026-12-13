<script setup lang="ts">
import { ref } from 'vue';
import { QBtn } from 'quasar';
import BasicTextField from '../../../components/BasicTextField.vue';
import AuthPasswordField from '../../../components/AuthPasswordField.vue';
import { Core } from '../../../core/core';
import { signIn } from '../session.service';
import type { UserSummary } from '../session.models';

const emit = defineEmits<{ signedIn: [user: UserSummary] }>();
const email = ref('');
const password = ref('');
const busy = ref(false);
const formError = ref('');
const { config, ui } = Core.getInstance();
const appName = config.current.appName;

/**
 * Envía el formulario y conserva las entradas cuando hay un rechazo.
 */
async function submit() {
  if (busy.value) return;
  ui.clear();
  formError.value = '';
  busy.value = true;
  try {
    const result = await signIn(email.value, password.value);
    if (result.ok) {
      emit('signedIn', result.user);
      ui.success('Iniciaste sesión correctamente.');
      return;
    }
    formError.value =
      result.code === 'invalid_credentials'
        ? 'Revisá el correo y la contraseña.'
        : 'Completá el correo y la contraseña correctamente.';
    ui.warning('Revisá los datos de acceso.');
  } catch {
    formError.value = 'No pudimos conectar con el servicio. Intentá otra vez.';
    ui.error('El servicio de acceso no está disponible.');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="login-layout">
    <section class="login-aside" :aria-label="appName">
      <div class="brand-lockup">
        <span class="wordmark-icon" aria-hidden="true">{{ appName.charAt(0) }}</span> {{ appName }}
      </div>
      <span class="login-aside-title">Panel de<br />gestión.</span>
    </section>
    <section class="login-content" aria-labelledby="sign-in-heading">
      <form class="login-form" @submit.prevent="submit">
        <h1 id="sign-in-heading">Iniciar sesión</h1>
        <BasicTextField
          id="email"
          v-model="email"
          label="Correo electrónico"
          type="email"
          autocomplete="username"
          :maxlength="254"
          required
        />
        <AuthPasswordField
          id="password"
          v-model="password"
          label="Contraseña"
          :error="formError"
          :disabled="busy"
        />
        <QBtn
          type="submit"
          label="Ingresar"
          :loading="busy"
          unelevated
          no-caps
          class="primary-button"
        >
          <template #loading>Cargando…</template>
        </QBtn>
      </form>
    </section>
  </main>
</template>
