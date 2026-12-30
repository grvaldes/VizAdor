import { computed, ref, shallowRef } from "vue"
import { readWorkbook, previewSheet } from "./workbook"

import { assignPictures } from "./forms/pictures"
import { MissingSheetError } from "./forms/BankForm"
import { ConsorcioForm } from "./forms/ConsorcioForm"

const forms = new Map([["consorcio", ConsorcioForm]])

export function useViewer(banks) {
  const bank = ref(banks[0])
  // Evita convertir cada celda de un libro grande en un objeto reactivo.
  const book = shallowRef(null)
  const form = shallowRef(null)
  const sheet = ref("")
  const filename = ref("")
  const status = ref("")
  const sheets = computed(() => book.value?.SheetNames ?? [])
  const preview = computed(() => previewSheet(book.value?.Sheets[sheet.value]))
  let request = 0

  function clearFile() {
    request++
    status.value = ""
    for (const field of form.value?.fields ?? []) field.dispose?.()
    for (const image of form.value?.images ?? []) {
      if (image.url) URL.revokeObjectURL(image.url)
    }
    form.value = null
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
      const Form = forms.get(bank.value.id)
      const workbook = readWorkbook(file.name, bytes, Boolean(Form))
      form.value = Form ? new Form(workbook) : null
      if (form.value?.images.length) assignPictures(workbook, form.value)
      delete workbook.files
      delete workbook.cfb
      book.value = workbook
      sheet.value = form.value?.sheet ?? sheets.value[0]
      filename.value = file.name
      status.value = ""
    } catch (error) {
      if (current === request) {
        status.value = error instanceof MissingSheetError ? error.message : "No se pudo abrir el libro. Elige un archivo .xls o .xlsx válido y sin contraseña."
      }
    }
  }

  return { bank, form, sheet, sheets, filename, status, preview, load, clearFile }
}
