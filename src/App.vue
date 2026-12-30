<script setup>
import FormView from "./forms/FormView.vue"
import { ref } from "vue"
import { useViewer } from "./useViewer"

const props = defineProps({ banks: { type: Array, required: true } })
const { bank, form, sheet, sheets, filename, status, preview, load, clearFile } = useViewer(props.banks)
const input = ref(null)
const dragging = ref(false)

function choose(event) {
  load(event.target.files[0])
  event.target.value = ""
}

function drop(event) {
  dragging.value = false
  load(event.dataTransfer.files[0])
}
</script>

<template>
  <div v-if="!filename">
    <h1>Revisión de libros</h1>
    <p>Selecciona la plantilla del banco y abre el archivo de Excel que quieres revisar.</p>
    <div class="row g-4">
      <div class="col-md-4">
        <section class="card h-100 p-4 rounded-4 shadow-sm">
          <h2><span>1</span>Plantilla bancaria</h2>
          <div id="banks" class="d-grid gap-2">
            <button v-for="item in banks" :key="item.id"
              class="btn d-flex align-items-center gap-2 border p-2 fw-semibold"
              :aria-pressed="item.id === bank.id" @click="bank = item">
              <b aria-hidden="true" :style="{ backgroundColor: item.color }">{{ item.sigla }}</b>
              {{ item.nombre }}
            </button>
          </div>
        </section>
      </div>
      <div class="col-md-8">
        <section class="card h-100 p-4 rounded-4 shadow-sm">
          <h2><span>2</span>Libro de Excel</h2>
          <div id="drop" :class="{ over: dragging }" @dragover.prevent="dragging = true"
            @dragleave="dragging = false" @drop.prevent="drop">
  <svg width="70" height="76" viewBox="0 0 70 76" fill="none" aria-hidden="true">
  <path d="M17 4h29l16 16v49H17z" fill="#d2f5e8" stroke="#15936f" stroke-width="2"/>
  <path d="M46 4v16h16M32 31h21v24H32M43 31v24M32 39h21M32 47h21" stroke="#15936f" stroke-width="2"/>
  <rect x="3" y="26" width="32" height="34" rx="5" fill="#087859"/><path d="M13 35l12 16m0-16L13 51" stroke="white" stroke-width="3.5"/></svg>
            <h3 id="name">Arrastra tu archivo aquí</h3>
            <p id="info">Formatos admitidos · .xls y .xlsx</p>
            <button id="open" class="btn btn-success fw-semibold" @click="input.click()">
              Seleccionar archivo
            </button>
            <input ref="input" id="file" type="file" accept=".xls,.xlsx" hidden @change="choose">
          </div>
          <p id="status" role="status">{{ status }}</p>
          <footer>El archivo se procesa en tu navegador y permanece en tu equipo.
            <template v-if="bank.id === 'consorcio'"> Para consultar la UF se envía solo la fecha de visita a mindicador.cl.</template>
          </footer>
        </section>
      </div>
    </div>
  </div>
  <section v-else id="preview" class="card rounded-4 shadow-sm">
    <div class="summary border-bottom p-3">
      <div class="d-flex align-items-center gap-2 fw-semibold">
        <b aria-hidden="true" :style="{ backgroundColor: bank.color }">{{ bank.sigla }}</b>
        {{ bank.nombre }}
      </div>
      <h1 id="name" class="fs-6 fw-normal text-truncate" :title="filename">{{ filename }}</h1>
      <button class="btn btn-outline-secondary btn-sm" @click="clearFile">Quitar archivo</button>
    </div>
    <FormView v-if="form" :form="form" />
    <template v-else>
      <div class="d-flex flex-wrap align-items-center gap-2 p-3">
        <label for="sheet">Hoja</label>
        <select id="sheet" class="form-select form-select-sm w-auto" v-model="sheet">
          <option v-for="name in sheets" :key="name" :value="name">{{ name }}</option>
        </select>
        <p class="m-0 ms-md-auto">Solo lectura · Primeras 20 filas y 10 columnas del rango utilizado</p>
      </div>
      <div v-if="preview" class="table-responsive">
        <table class="table table-bordered table-sm">
          <thead class="table-light">
            <tr><th></th><th v-for="column in preview.columns" :key="column" scope="col">{{ column }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in preview.rows" :key="row.number">
              <th scope="row">{{ row.number }}</th>
              <td v-for="(cell, i) in row.cells" :key="i">{{ cell }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else>Hoja vacía</p>
    </template>
  </section>
</template>
