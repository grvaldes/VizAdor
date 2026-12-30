import { computed, ref, shallowRef } from "vue"
import { readWorkbook, previewSheet } from "./workbook"

export function useViewer(banks) {
  const bank = ref(banks[0])
  // Evita convertir cada celda de un libro grande en un objeto reactivo.
  const book = shallowRef(null)
  const sheet = ref("")
  const filename = ref("")
  const status = ref("")
  const sheets = computed(() => book.value?.SheetNames ?? [])
  const preview = computed(() => previewSheet(book.value?.Sheets[sheet.value]))
  let request = 0

  function clearFile() {
    request++
    status.value = ""
    book.value = null
    filename.value = ""
    sheet.value = ""
  }

  async function load(file) {
    if (!file) return
    clearFile()
    const current = request
    status.value = "Abriendo…"
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (current !== request) return
      book.value = readWorkbook(file.name, bytes)
      sheet.value = sheets.value[0]
      filename.value = file.name
      status.value = ""
    } catch {
      if (current === request) {
        status.value = "No se pudo abrir el libro. Elige un archivo .xls o .xlsx válido y sin contraseña."
      }
    }
  }

  return { bank, sheet, sheets, filename, status, preview, load, clearFile }
}
