<script setup lang="ts">
import { computed, ref } from 'vue';
import { symOutlinedDomain } from '@quasar/extras/material-symbols-outlined';
import {
  QBtn,
  QDrawer,
  QHeader,
  QIcon,
  QItem,
  QItemSection,
  QLayout,
  QList,
  QMenu,
  QPageContainer,
  QSeparator,
  QToolbar,
  QTooltip,
  useQuasar,
} from 'quasar';
import BasicSelect from '../components/BasicSelect.vue';
import type { SelectOption } from '../components/BasicSelect.vue';
import { RouterLink } from 'vue-router';
import { Core } from '../core/core';

defineProps<{
  userName: string;
  email: string;
  roleLabel?: string;
  initials: string;
  companies: SelectOption<string>[];
  signingOut: boolean;
  authenticated: boolean;
}>();
const companyId = defineModel<string | null>('company', { required: true });
const emit = defineEmits<{ closeSession: [] }>();
const menuOpen = ref(false);
const drawerOpen = ref(false);
const drawerMini = ref(false);
const drawerBreakpoint = 780;
const $q = useQuasar();
const appName = Core.getInstance().config.current.appName;
const desktop = computed(() => $q.screen.width > drawerBreakpoint);
const compact = computed(() => desktop.value && drawerMini.value);

/**
 * Cierra el menú de cuenta antes de solicitar la confirmación.
 */
function requestSignOut() {
  menuOpen.value = false;
  emit('closeSession');
}
</script>

<template>
  <QLayout view="lHh LpR fFf" class="app-layout">
    <QBtn
      v-if="!desktop"
      flat
      dense
      icon="menu"
      class="drawer-toggle mobile-drawer-toggle"
      aria-label="Menú principal"
      aria-controls="app-navigation"
      :aria-expanded="drawerOpen"
      @click="drawerOpen = !drawerOpen"
    />
    <QHeader class="app-header">
      <QToolbar class="app-toolbar">
        <QBtn
          v-if="desktop"
          flat
          dense
          icon="menu"
          class="drawer-toggle"
          aria-label="Menú principal"
          aria-controls="app-navigation"
          :aria-expanded="drawerOpen"
          @click="drawerOpen = !drawerOpen"
        />
        <div v-if="companies.length" class="header-company">
          <BasicSelect
            v-model="companyId"
            :options="companies"
            :styles="{ control: { height: '36px' } }"
            aria-label="Empresa"
          >
            <template #selected="{ option }">
              <span class="header-company-value" :title="option.label"
                ><QIcon :name="symOutlinedDomain" size="19px" aria-hidden="true" /><span>{{
                  option.label
                }}</span></span
              >
            </template>
          </BasicSelect>
        </div>
        <QBtn
          flat
          no-caps
          class="user-menu-trigger"
          aria-label="Menú de usuario"
          :loading="signingOut"
          :aria-expanded="menuOpen"
          @click="menuOpen = !menuOpen"
        >
          <span class="avatar" aria-hidden="true">{{ initials }}</span><span
            class="user-menu-name"
            >{{ userName }}</span
          >
          <QIcon
            class="user-menu-chevron"
            :name="menuOpen ? 'expand_less' : 'expand_more'"
            size="19px"
            aria-hidden="true"
          />
          <QMenu v-model="menuOpen" no-parent-event anchor="bottom right" self="top right">
            <QList class="user-menu" aria-label="Opciones de cuenta">
              <QItem class="user-menu-profile">
                <QItemSection avatar
                  ><span class="avatar" aria-hidden="true">{{ initials }}</span></QItemSection
                >
                <QItemSection
                  ><strong>{{ userName }}</strong
                  ><span class="user-menu-meta">{{ email }}</span
                  ><span v-if="roleLabel" class="user-menu-role">{{
                    roleLabel
                  }}</span></QItemSection
                >
              </QItem>
              <QSeparator v-if="authenticated" />
              <QItem
                v-if="authenticated"
                clickable
                class="user-menu-action user-menu-logout"
                @click="requestSignOut"
              >
                <QItemSection avatar
                  ><QIcon name="logout" size="19px" aria-hidden="true"
                /></QItemSection>
                <QItemSection>Cerrar sesión</QItemSection>
              </QItem>
            </QList>
          </QMenu>
        </QBtn>
      </QToolbar>
    </QHeader>
    <QDrawer
      v-model="drawerOpen"
      :breakpoint="drawerBreakpoint"
      :width="208"
      :mini-width="64"
      :mini="compact"
      show-if-above
      class="app-drawer"
      :class="{ 'app-drawer--compact': compact }"
    >
      <div class="drawer-brand">
        <div class="brand-lockup" :aria-label="appName">
          <span class="wordmark-icon" aria-hidden="true">{{ appName.charAt(0) }}</span><span
            v-if="!compact"
            >{{ appName }}</span
          >
        </div>
      </div>
      <nav id="app-navigation" aria-label="Navegación principal" class="sidebar-nav">
        <RouterLink
          :to="{ name: 'records' }"
          aria-current="page"
          aria-label="Registros"
          @click="!desktop && (drawerOpen = false)"
        >
          <span class="nav-grid" aria-hidden="true"></span><span v-if="!compact">Registros</span>
          <QTooltip v-else anchor="center right" self="center left">Registros</QTooltip>
        </RouterLink>
      </nav>
      <div v-if="desktop" class="drawer-footer">
        <QBtn
          flat
          no-caps
          :icon="compact ? 'chevron_right' : 'chevron_left'"
          :label="compact ? undefined : 'Comprimir menú'"
          :aria-label="compact ? 'Expandir menú' : 'Comprimir menú'"
          @click="drawerMini = !drawerMini"
        />
      </div>
    </QDrawer>
    <QPageContainer class="app-page-container"><slot /></QPageContainer>
  </QLayout>
</template>
