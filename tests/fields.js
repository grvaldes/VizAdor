import { createApp } from "vue"
import FormView from "../src/forms/FormView.vue"
import { BankForm, ButtonListField, ListField, Spacer, CellTextField, CellTextBoxField, ImageField, TextField } from "../src/forms/BankForm"

const page = XLSX.utils.aoa_to_sheet([
  ["Tipo", "Anterior"],
  ["Acceso", "Sí"],
  ["Estado", "Pendiente"],
  ["Código", "ABC"],
  ["auto", 1234.5], ["text", "001234"], ["integer", 1234],
  ["decimal", 1234.567], ["clp", 1234567], ["uf", 1234.5],
  ["date", 1], ["percentage", 0.125], ["rut", "12345678k"], ["raw", 125.5],
  ["Notas", "Primera línea"], ["Resumen", "Solo lectura"]
])
page.B5.z = "0.00"
const form = new BankForm({ Workbook: { WBProps: { date1904: true } }, Sheets: { Datos: page } }, "Datos")
form.fields = [
  new CellTextField(form.page, "A4", "B4", { readOnly: true }),
  new CellTextBoxField(form.page, "A15", "B15", { cols: 6 }),
  new CellTextBoxField(form.page, "A16", "B16", { cols: 6, readOnly: true }),
  new TextField("Revisar antecedentes", { color: "#a12345", cols: 6, rows: 2 }),
  new TextField("Nota sin color personalizado", { cols: 6, rows: 2 }),
  new ImageField("Prueba", "house", "C1", { cols: 6, rows: 4 }),
  new Spacer({ cols: 6, rows: 2 }),
  new ListField(form.page, "A1", "B1", ["Casa", "Departamento", "Oficina", "Otro"], { cols: 6, rows: 2 }),
  new Spacer(),
  new ButtonListField(form.page, "A2", "B2", ["Sí", "No"], { cols: 6 }),
  new ButtonListField(form.page, "A3", "B3", ["Bueno", "Regular", "Pendiente"], { cols: 6 })
]
for (let row = 5; row <= 14; row++) {
  const format = page["A" + row].v
  form.fields.push(new CellTextField(form.page, "A" + row, "B" + row, { format }))
}
form.fields[0].value = "Cambio"
window.cells = page
createApp(FormView, { form }).mount("#app")
