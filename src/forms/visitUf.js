import { shallowReactive, watch } from "vue"
import { TextField } from "./BankForm"
import { parseValue } from "./formatters"

const pesos = new Intl.NumberFormat("es-CL", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
})

function visitDate(field) {
  const text = field.value.trim()
  if (!text || parseValue(text, field).error) return null
  const [day, month, year] = text.split(/[-/]/)
  return [day.padStart(2, "0"), month.padStart(2, "0"), year].join("-")
}

export async function fetchUf(date, signal) {
  const response = await fetch(`https://mindicador.cl/api/uf/${date}`, {
    signal, credentials: "omit", referrerPolicy: "no-referrer", redirect: "error"
  })
  if (!response.ok) throw new Error("Consulta de UF fallida")
  const { codigo, serie } = await response.json()
  const iso = date.split("-").reverse().join("-")
  const entry = serie?.find(item => item.fecha?.slice(0, 10) === iso)
  if (codigo !== "uf" || !Number.isFinite(entry?.valor) || entry.valor <= 0) return null
  return entry.valor
}

export function visitUfField(visit, layout) {
  const field = shallowReactive(new TextField("", layout))
  const label = "Valor de la UF al día de la visita"
  field.dispose = watch(() => visitDate(visit), async (date, previous, onCleanup) => {
    if (!date) {
      field.text = "Ingresa una fecha de visita válida para consultar la UF."
      return
    }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    let active = true
    onCleanup(() => {
      active = false
      clearTimeout(timeout)
      controller.abort()
    })
    field.text = `Consultando UF del ${date}…`
    try {
      const value = await fetchUf(date, controller.signal)
      if (active) field.text = value === null
        ? `Sin valor de UF publicado para el ${date}.`
        : `${label}: $${pesos.format(value)}`
    } catch {
      if (active) field.text = `No se pudo consultar la UF del ${date}. Revisa tu conexión.`
    } finally {
      clearTimeout(timeout)
    }
  }, { immediate: true })
  return field
}
