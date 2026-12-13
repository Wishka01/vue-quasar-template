<template>
  <span
    class="spinner"
    :class="{ 'spinner--animated': animated }"
    :style="spinnerStyles"
    role="status"
    aria-label="Cargando"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  size?: number | string;
  width?: number | string;
  height?: number | string;
  color?: string;
  animated?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  size: 32,
  color: '#FFF',
  animated: true,
});

/**
 * Expresa una dimensión numérica en píxeles.
 * @param value Medida numérica o cadena CSS.
 * @return Valor compatible con CSS.
 */
function parseDimension(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value;
}

const spinnerStyles = computed(() => {
  const defaultSize = parseDimension(props.size);
  return {
    width: props.width !== undefined ? parseDimension(props.width) : defaultSize,
    height: props.height !== undefined ? parseDimension(props.height) : defaultSize,
    borderColor: `color-mix(in srgb, ${props.color} 25%, transparent)`,
    borderTopColor: props.color,
  };
});
</script>

<style scoped>
.spinner {
  display: inline-block;
  flex-shrink: 0;
  box-sizing: border-box;

  border-width: 3px;
  border-style: solid;
  border-radius: 50%;
}

.spinner--animated {
  animation: spinner-rotation 0.8s linear infinite;
}

@keyframes spinner-rotation {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner--animated {
    animation-duration: 1.5s;
  }
}
</style>
