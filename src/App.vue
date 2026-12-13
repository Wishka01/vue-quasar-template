<script setup lang="ts">
import { QBtn, QSpinner } from 'quasar';
import { RouterView } from 'vue-router';
import { Core } from './core/core';
import SignInForm from './modules/session/pages/SignInForm.vue';
import { restoreCurrentSession } from './modules/session';

const { auth, config } = Core.getInstance();
const session = auth.state;
const demo = config.current.sessionMode === 'demo';
</script>

<template>
  <RouterView v-if="demo || session.status === 'authenticated'" />
  <main v-else-if="session.status === 'pending'" class="app-state" role="status">
    <QSpinner size="1.5em" /> Comprobando sesión…
  </main>
  <main v-else-if="session.status === 'unavailable'" class="app-state">
    <p role="alert">No pudimos comprobar la sesión.</p>
    <QBtn
      label="Reintentar"
      unelevated
      no-caps
      class="primary-button"
      @click="restoreCurrentSession"
    />
  </main>
  <SignInForm v-else @signed-in="auth.setUser($event)" />
</template>
