const precision = { integer: 0, decimal: 2, clp: 0, uf: 2, percentage: 2 }
const day = 86400000

// Las fechas de Excel son días de calendario sin zona horaria.
function dateText(serial, date1904) {
  const date = XLSX.SSF.parse_date_code(serial, { date1904 })
  if (!date) return String(serial)
  return [date.d, date.m, date.y].map(n => String(n).padStart(2, "0")).join("-")
}

function dateSerial(text, date1904) {
  const match = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(text)
  if (!match) return null
  const [, d, m, y] = match.map(Number)
  const utc = Date.UTC(y, m - 1, d)
  const date = new Date(utc)
  if (date.getUTCDate() !== d || date.getUTCMonth() !== m - 1 || y < (date1904 ? 1904 : 1900)) return null
  if (date1904) return (utc - Date.UTC(1904, 0, 1)) / day
  // Excel reserva el día 60 para el 29 de febrero de 1900.
  return (utc - Date.UTC(1899, 11, 31)) / day + Number(utc >= Date.UTC(1900, 2, 1))
}

function rutText(value) {
  const clean = String(value).replace(/[.\s-]/g, "").toUpperCase()
  if (!/^\d{1,8}[\dK]$/.test(clean)) return null
  return clean.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "-" + clean.at(-1)
}

export function cellText(cell, { format, decimals, date1904 }, editing = false) {
  if (cell?.v == null) return ""
  const value = cell.v
  if (cell.t === "e") return XLSX.utils.format_cell(cell)
  if (format === "raw") return String(value)
  if (format === "rut") return rutText(value) ?? String(value)
  if (format === "text" || (format === "auto" && !editing)) return XLSX.utils.format_cell(cell)
  if (typeof value !== "number") return String(value)
  if (format === "date" || (format === "auto" && cell.z && XLSX.SSF.is_date(cell.z))) {
    return dateText(value, date1904)
  }
  if (editing) {
    if (format === "percentage") return new Intl.NumberFormat("es-CL", {
      style: "percent", useGrouping: false, maximumSignificantDigits: 17
    }).format(value).replace(/[%\s]/g, "")
    return String(value).replace(".", ",")
  }
  const digits = decimals ?? precision[format]
  const number = new Intl.NumberFormat("es-CL", {
    style: format === "percentage" ? "percent" : "decimal",
    minimumFractionDigits: digits, maximumFractionDigits: digits
  }).format(value)
  if (format === "clp") return "$" + number
  if (format === "uf") return number + " UF"
  return number
}

function parseNumber(text, format) {
  if (format === "clp") text = text.replace(/^\$\s*/, "")
  if (format === "uf") text = text.replace(/\s*UF$/i, "")
  if (format === "percentage") text = text.replace(/\s*%$/, "")
  if (format === "raw") {
    if (!/^[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(text)) return null
  } else {
    if (!/^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(text)) return null
    text = text.replaceAll(".", "").replace(",", ".")
  }
  const value = Number(format === "percentage" ? text + "e-2" : text)
  if (!Number.isFinite(value) || (format === "integer" && !Number.isInteger(value))) return null
  return value
}

export function parseValue(input, { format, original, date1904 }) {
  if (input === "") return { t: "z", v: undefined }
  if (format === "rut") {
    const rut = rutText(input)
    if (!rut) return { error: "Usa un RUT con dígito verificador." }
    return { t: "s", v: rut }
  }
  if (format === "date" || (format === "auto" && original?.z && XLSX.SSF.is_date(original.z))) {
    const serial = dateSerial(input.trim(), date1904)
    if (serial == null) return { error: "Ingresa una fecha válida en formato DD-MM-AAAA." }
    const time = typeof original?.v === "number" ? original.v % 1 : 0
    return { t: "n", v: serial + time, z: original?.z || "dd-mm-yyyy" }
  }
  if (Object.hasOwn(precision, format) || (format !== "text" && original?.t === "n")) {
    const value = parseNumber(input.trim(), format)
    if (value == null) return { error: format === "integer" ? "Ingresa un número entero." :
      format === "raw" ? "Usa punto decimal sin separadores de miles." : "Usa punto para los miles y coma para los decimales." }
    return { t: "n", v: value }
  }
  return { t: "s", v: input }
}
