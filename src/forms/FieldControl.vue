<script setup>
import { ref, useId } from "vue"
import { ButtonListField, CellTextBoxField, ListField } from "./BankForm"

const props = defineProps({ field: { type: Object, required: true } })
const id = useId()
const draft = ref(null)
const error = ref("")

function begin(event) {
  if (draft.value !== null) return
  draft.value = props.field.editValue
  // Cambiar el formato antes de que el navegador seleccione el texto.
  event.target.value = draft.value
  event.target.select()
}

function finish() {
  if (draft.value === null) return
  error.value = props.field.commit(draft.value)
  if (!error.value) draft.value = null
}

function cancel() {
  draft.value = null
  error.value = ""
}
</script>

<template>
  <div v-if="!field.readOnly && field instanceof ButtonListField" class="input-group" :class="{ changed: field.changed }" role="radiogroup" :aria-labelledby="id">
    <div :id="id" class="input-group-text fw-semibold text-wrap text-start">{{ field.label }}</div>
    <template v-for="(option, index) in field.options" :key="option">
      <input type="radio" class="btn-check" :name="id" :id="`${id}-${index}`"
        :value="option" v-model="field.value" autocomplete="off">
      <label class="btn btn-outline-success flex-fill" :for="`${id}-${index}`">{{ option }}</label>
    </template>
  </div>
  <div v-else-if="field instanceof CellTextBoxField" class="text-box" :class="{ changed: field.changed }">
    <label class="input-group-text fw-semibold text-wrap text-start rounded-bottom-0" :for="id">{{ field.label }}</label>
    <textarea :id="id" class="form-control rounded-top-0" :rows="field.rows" wrap="soft"
      :readonly="field.readOnly" :class="{ 'bg-body-tertiary': field.readOnly, 'is-invalid': error }"
      :aria-invalid="Boolean(error)" :aria-describedby="error ? id + '-error' : undefined"
      :value="draft ?? field.value" @focus="field.formattedInput && !field.readOnly && begin($event)"
      @input="field.formattedInput ? draft = $event.target.value : field.value = $event.target.value"
      @blur="finish" @keydown.esc.prevent="cancel(); $event.target.blur()"></textarea>
  </div>
  <div v-else class="input-group" :class="{ changed: field.changed }">
    <label class="input-group-text fw-semibold text-wrap text-start" :for="id">{{ field.label }}</label>
    <input v-if="field.readOnly" class="form-control bg-body-tertiary" :id="id" readonly :value="field.value">
    <select v-else-if="field instanceof ListField" class="form-select" :id="id" v-model="field.value">
      <option disabled value="">Selecciona una opción</option>
      <option v-if="field.unmatched" disabled :value="field.value">{{ field.value }}</option>
      <option v-for="option in field.options" :key="option" :value="option">{{ option }}</option>
    </select>
    <input v-else-if="field.formattedInput" class="form-control" :id="id" autocomplete="off"
      :value="draft ?? field.value" :class="{ 'is-invalid': error }"
      :aria-invalid="Boolean(error)" :aria-describedby="error ? id + '-error' : undefined"
      @focus="begin" @input="draft = $event.target.value; error = ''"
      @blur="finish" @keydown.enter.prevent="$event.target.blur()"
      @keydown.esc.prevent="cancel(); $event.target.blur()">
    <input v-else class="form-control" :id="id" v-model="field.value" autocomplete="off">
  </div>
  <div v-if="error" :id="id + '-error'" class="form-text text-danger" role="alert">{{ error }}</div>
  <div v-if="field.unmatched" class="form-text text-danger">
    Valor fuera de la lista: {{ field.value }}
  </div>
</template>

<style scoped>
.input-group-text { max-width: 48%; overflow-wrap: anywhere; }
.text-box .input-group-text { max-width: 100%; }
.text-box textarea {
  margin-top: -1px;
  min-height: 4rem;
  height: calc(var(--rows) * 2.875rem - 2.8125rem);
  resize: vertical;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.changed .form-control,
.changed .form-select,
.changed .btn-check:checked + .btn {
  color: #1148ad;
  background-color: #edf4ff;
  border-color: #5684cc;
  font-weight: 600;
}
</style>
