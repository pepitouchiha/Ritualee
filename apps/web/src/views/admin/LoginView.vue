<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import BaseButton from '@/components/common/BaseButton.vue';
import BaseInput from '@/components/common/BaseInput.vue';
import { redirectTarget } from '@/router/guards';
import { ApiClientError } from '@/services/http';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const email = ref('');
const password = ref('');
const submitting = ref(false);
const serverError = ref<string | null>(null);

async function onSubmit(): Promise<void> {
  serverError.value = null;
  submitting.value = true;

  try {
    await auth.login({ email: email.value.trim(), password: password.value });
    await router.replace(redirectTarget(route));
  } catch (cause) {
    // El servidor devuelve el MISMO mensaje para email inexistente y
    // contraseña incorrecta: no se revela si la cuenta existe.
    serverError.value =
      cause instanceof ApiClientError
        ? cause.message
        : 'No pudimos iniciar sesión. Inténtalo de nuevo.';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="login">
    <div class="login__card">
      <p class="rt-eyebrow">Ritualeé</p>
      <h1 class="login__title">Panel de administración</h1>

      <form class="login__form" novalidate @submit.prevent="onSubmit">
        <BaseInput
          v-model="email"
          label="Correo electrónico"
          type="email"
          autocomplete="email"
          required
          :disabled="submitting"
        />

        <BaseInput
          v-model="password"
          label="Contraseña"
          type="password"
          autocomplete="current-password"
          required
          :disabled="submitting"
        />

        <p v-if="serverError !== null" class="login__error" role="alert">{{ serverError }}</p>

        <BaseButton type="submit" block size="lg" :loading="submitting">Entrar</BaseButton>
      </form>
    </div>
  </main>
</template>

<style scoped>
.login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--rt-space-5);
  background: var(--rt-surface-soft);
}

.login__card {
  width: 100%;
  max-width: 420px;
  padding: var(--rt-space-7);
  border-radius: var(--rt-radius-lg);
  background: var(--rt-white);
  box-shadow: var(--rt-shadow-lg);
}

.login__title {
  margin-block: var(--rt-space-2) var(--rt-space-6);
  font-size: var(--rt-text-2xl);
}

.login__form {
  display: flex;
  flex-direction: column;
  gap: var(--rt-space-4);
}

.login__error {
  padding: var(--rt-space-3);
  border-radius: var(--rt-radius-sm);
  background: #fdf0f2;
  color: var(--rt-color-danger);
  font-size: var(--rt-text-sm);
}
</style>
