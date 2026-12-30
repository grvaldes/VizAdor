<script setup>
import FieldControl from "./FieldControl.vue"
import { Title, Subtitle, Separator, Spacer, ImageField, TextField } from "./BankForm"
import { reactive } from "vue"
const failed = reactive(new Set())
defineProps({ form: { type: Object, required: true } })
</script>

<template>
  <div class="p-3 p-md-4">
    <div class="form-grid mb-2">
      <div v-for="(field, index) in form.fields" :key="index" class="form-item"
        :class="{ 'd-none d-md-flex': field instanceof Spacer && field.cols < 12 }"
        :style="{ '--cols': field.cols, '--rows': field.rows }">
        <figure v-if="field instanceof ImageField" class="d-flex flex-column flex-grow-1 mb-0">
          <figcaption class="input-group-text fw-semibold text-wrap justify-content-center rounded-bottom-0">{{ field.title }}</figcaption>
          <img v-if="field.url && !failed.has(field.cell)" :src="field.url" :alt="field.title"
            class="image-slot w-100 rounded-bottom object-fit-contain" @error="failed.add(field.cell)">
          <div v-else class="image-slot placeholder-slot rounded-bottom d-flex flex-column align-items-center justify-content-center gap-2">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="1.4" stroke-linejoin="round" aria-hidden="true">
              <path v-if="field.icon === 'house'" d="M2 11 12 3 22 11 M5 9V21H19V9 M10 21V14H14V21"/>
              <path v-else d="M2 5 9 2 15 5 22 2V19L15 22 9 19 2 22Z M9 2V19 M15 5V22"/>
            </svg>
            Imagen no disponible cerca de {{ field.cell }}
          </div>
        </figure>
        <h2 v-else-if="field instanceof Title" class="form-title">{{ field.text }}</h2>
        <h3 v-else-if="field instanceof Subtitle" class="form-subtitle">{{ field.text }}</h3>
        <div v-else-if="field instanceof TextField" class="static-text" :style="{ color: field.color }">{{ field.text }}</div>
        <hr v-else-if="field instanceof Separator" class="my-2">
        <div v-else-if="field instanceof Spacer" class="form-spacer" aria-hidden="true"></div>
        <FieldControl v-else :field="field" />
      </div>
    </div>
    <p class="mb-0">{{ form.sheet }} · Los cambios son temporales y se pierden al quitar el archivo o recargar la página.</p>
  </div>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-auto-rows: minmax(2.375rem, auto);
  gap: .5rem;
}
.form-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
  grid-column: span var(--cols);
  grid-row: span var(--rows);
}
.form-item > :deep(.input-group), .form-spacer { flex: 1; }
@media (max-width: 767.98px) {
  .form-item { grid-column: 1 / -1; }
}
.static-text {
  margin-block: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.form-title {
  margin: .25rem 0;
  padding-left: .75rem;
  border-left: 4px solid #07755d;
  color: #152f40;
  font-size: 1.25rem;
}
.form-subtitle {
  margin: .25rem 0;
  color: #365364;
  font-size: 1rem;
}
figcaption { overflow-wrap: anywhere; }
.image-slot {
  flex: 1 1 0;
  min-height: 0;
  height: 0;
  overflow: hidden;
  color: #526f7c;
  background: #f3f8fa;
  border: var(--bs-border-width) solid var(--bs-border-color);
  border-top: 0;
  font-size: 14px;
}
.placeholder-slot { min-height: 5rem; }
</style>
