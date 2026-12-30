export function readWorkbook(name, bytes, bookFiles = false) {
  // SheetJS también interpreta archivos de texto como hojas de cálculo.
  const signature = bytes[0] * 256 + bytes[1]
  if (!/\.xlsx?$/i.test(name) || ![0x504b,0xd0cf,0x0908,0x0904,0x0902,0x0900].includes(signature)) {
    throw Error("Formato inválido")
  }
  const book = XLSX.read(bytes, { cellHTML: false, cellNF: true, bookFiles })
  if (!book.SheetNames.length) throw Error("Libro sin hojas")
  return book
}

export function previewSheet(page) {
  if (!page?.["!ref"]) return null
  const { s, e } = XLSX.utils.decode_range(page["!ref"])
  const columns = []
  const rows = []
  for (let c = s.c; c <= Math.min(e.c, s.c + 9); c++) {
    columns.push(XLSX.utils.encode_col(c))
  }
  for (let r = s.r; r <= Math.min(e.r, s.r + 19); r++) {
    const number = r + 1
    const cells = columns.map(column => {
      const cell = page[column + number]
      return cell ? XLSX.utils.format_cell(cell) : ""
    })
    rows.push({ number, cells })
  }
  return { columns, rows }
}
