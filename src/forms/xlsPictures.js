// BIFF8 divide los dibujos OfficeArt entre varios registros y continuaciones.
function drawings(stream, sheetIndex) {
  const view = new DataView(stream.buffer, stream.byteOffset, stream.length)
  const offsets = []
  const catalog = [], shapes = []
  let active = false, parts
  for (let p = 0; p + 4 <= stream.length;) {
    const id = view.getUint16(p, true)
    const end = p + 4 + view.getUint16(p + 2, true)
    if (end > stream.length) break
    if (id === 0x85) offsets.push(view.getUint32(p + 4, true))
    if (p === offsets[sheetIndex]) active = true
    if (active && id === 0x0a) break
    if (id !== 0x3c) {
      if (id === 0xeb || (id === 0xec && active)) {
        parts = id === 0xeb ? catalog : shapes
      } else parts = null
    }
    if (parts) parts.push(stream.subarray(p + 4, end))
    p = end
  }
  return [catalog, shapes].map(chunks => {
    const bytes = new Uint8Array(chunks.reduce((n, chunk) => n + chunk.length, 0))
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.length
    }
    return bytes
  })
}

// Recorrido lineal de contenedores y registros OfficeArt.
function* records(bytes) {
  const view = new DataView(bytes.buffer)
  for (let p = 0; p + 8 <= bytes.length;) {
    const flags = view.getUint16(p, true)
    const type = view.getUint16(p + 2, true)
    const length = view.getUint32(p + 4, true)
    p += 8
    if (p + length > bytes.length) break
    yield { type, count: flags >> 4, data: new DataView(bytes.buffer, p, length) }
    if ((flags & 15) !== 15) p += length
  }
}

function picture(entry) {
  // OfficeArtFBSE, nombre opcional y cabecera BLIP con uno o dos UID.
  if (entry.byteLength < 44) return
  const start = 36 + entry.getUint8(33)
  if (start + 8 > entry.byteLength) return
  const type = entry.getUint16(start + 2, true)
  if (![0xf01d, 0xf01e, 0xf02a].includes(type)) return
  const offset = start + 8 + ((entry.getUint16(start, true) & 16) ? 33 : 17)
  if (offset < entry.byteLength) return new Uint8Array(entry.buffer, entry.byteOffset + offset, entry.byteLength - offset)
}

export function xlsPictures(book, sheet) {
  const stream = XLSX.CFB.find(book.cfb, "Workbook").content
  const [catalog, shapes] = drawings(new Uint8Array(stream), book.SheetNames.indexOf(sheet))
  const images = [null] // Los índices de la propiedad pib empiezan en uno.
  for (const { type, data } of records(catalog)) {
    if (type === 0xf007) images.push(picture(data))
  }
  const result = []
  let index
  for (const { type, count, data } of records(shapes)) {
    if (type === 0xf004) index = undefined
    if (type === 0xf00b) {
      for (let i = 0; i < count && i * 6 + 6 <= data.byteLength; i++) {
        if ((data.getUint16(i * 6, true) & 0x3fff) === 260) index = data.getUint32(i * 6 + 2, true)
      }
    }
    if (type === 0xf010 && images[index] && data.byteLength >= 18) {
      const [c, r, right, bottom] = [2, 6, 10, 14].map(p => data.getUint16(p, true))
      result.push({ c, r, right, bottom, bytes: images[index] })
    }
  }
  return result
}
