// BIFF8: las reglas DV (0x01be) no aparecen en las celdas que entrega SheetJS.
export function xlsLists(book, sheet) {
  const stream = book.cfb && XLSX.CFB.find(book.cfb, "Workbook")?.content
  const rules = []
  if (!stream) return rules
  const index = book.SheetNames.indexOf(sheet)
  let tab = 0, start = -1
  const word = i => stream[i] | (stream[i + 1] << 8)
  for (let p = 0; p + 4 <= stream.length;) {
    const id = word(p)
    const end = p + 4 + word(p + 2)
    if (end > stream.length) break
    if (id === 0x85 && tab++ === index) start = word(p + 4) + word(p + 6) * 65536
    if (start !== -1 && p >= start) {
      if (id === 0x0a) break
      if (id === 0x01be && (stream[p + 4] & 15) === 3) {
        const bytes = new Uint8Array(stream.slice(p + 4, end))
        try {
          readList(new DataView(bytes.buffer), book.Sheets[sheet], rules)
        } catch (error) {
          if (!(error instanceof RangeError)) throw error
        }
      }
    }
    p = end
  }
  return rules
}

function readList(data, page, rules) {
  const word = i => data.getUint16(i, true)
  const byte = i => data.getUint8(i)
  // Omitir los cuatro textos de ayuda y error.
  let p = 4
  for (let i = 0; i < 4; i++) p += 3 + word(p) * (1 + (byte(p + 2) & 1))
  const token = p + 4
  const items = new Set()
  if (byte(token) === 0x17) {
    // Lista literal con separadores nulos, comprimida o UTF-16.
    const wide = byte(token + 2) & 1
    let text = ""
    for (let i = 0; i < byte(token + 1); i++) {
      text += String.fromCharCode(wide ? word(token + 3 + i * 2) : byte(token + 3 + i))
    }
    for (const value of text.split("\0")) if (value.trim()) items.add(value)
  } else if (byte(token) === 0x25) {
    // Referencia a un rango de la misma hoja.
    const top = word(token + 1), bottom = word(token + 3)
    const left = word(token + 5) & 255, right = word(token + 7) & 255
    if (top !== bottom && left !== right) return
    for (let r = top; r <= bottom; r++) {
      for (let c = left; c <= right; c++) {
        const value = XLSX.utils.format_cell(page[XLSX.utils.encode_cell({ r, c })])
        if (value.trim()) items.add(value)
      }
    }
  }
  if (!items.size) return
  // Después de las dos fórmulas se encuentran los rangos de destino.
  for (let i = 0; i < 2; i++) p += 4 + word(p)
  const count = word(p)
  p += 2
  const options = [...items]
  for (let i = 0; i < count; i++, p += 8) {
    rules.push({ top: word(p), bottom: word(p + 2), left: word(p + 4), right: word(p + 6), options })
  }
}
