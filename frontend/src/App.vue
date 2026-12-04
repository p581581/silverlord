<template>
  <RouterView :class="{ 'interior-page': $route.path !== '/' }" />
  <Toast />
</template>

<script setup lang="ts">
import Toast from 'primevue/toast'
</script>
