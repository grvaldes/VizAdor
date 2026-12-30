import { xlsPictures } from "./xlsPictures"

function xlsxPictures(files, sheet) {
  const all = (node, name) => Array.from(node.getElementsByTagNameNS("*", name))
  const first = (node, name) => all(node, name)[0]
  function xml(path) {
    const text = new TextDecoder().decode(new Uint8Array(files[path].content))
    return new DOMParser().parseFromString(text, "application/xml")
  }
  function relationships(path) {
    const rels = path.replace(/([^/]+)$/, "_rels/$1.rels")
    const targets = new Map()
    for (const rel of all(xml(rels), "Relationship")) {
      if (rel.getAttribute("TargetMode") === "External") continue
      const url = new URL(rel.getAttribute("Target"), "https://local.invalid/" + path)
      if (url.origin === "https://local.invalid") targets.set(rel.getAttribute("Id"), url.pathname.slice(1))
    }
    return (node, key = "id") => targets.get(Array.from(node.attributes).find(a => a.localName === key)?.value)
  }
  const workbook = "xl/workbook.xml"
  const tab = all(xml(workbook), "sheet").find(item => item.getAttribute("name") === sheet)
  const page = relationships(workbook)(tab)
  const drawing = first(xml(page), "drawing")
  if (!drawing) return []
  const path = relationships(page)(drawing)
  const media = relationships(path)
  const result = []
  for (const anchor of xml(path).documentElement.children) {
    const from = first(anchor, "from")
    const to = first(anchor, "to") || from
    const blip = first(anchor, "blip")
    if (!from || !blip || !first(anchor, "pic")) continue
    const file = files[media(blip, "embed")]
    if (!file) continue
    const [c, r, right, bottom] = [from, to].flatMap(node =>
      ["col", "row"].map(key => Number(first(node, key)?.textContent)))
    result.push({ c, r, right, bottom, bytes: new Uint8Array(file.content) })
  }
  return result
}

export function assignPictures(book, form) {
  let pictures
  try {
    pictures = book.cfb ? xlsPictures(book, form.sheet) : xlsxPictures(book.files, form.sheet)
  } catch {
    // Un dibujo incompatible no debe impedir que se editen las celdas.
    return
  }
  const matches = []
  for (const field of form.images) {
    const { c, r } = XLSX.utils.decode_cell(field.cell)
    for (const pic of pictures) {
      const distance = Math.hypot(Math.max(pic.c - c, c - pic.right, 0), Math.max(pic.r - r, r - pic.bottom, 0))
      if (distance <= 3) matches.push({ field, pic, distance, start: Math.hypot(pic.c - c, pic.r - r) })
    }
  }
  matches.sort((a, b) => a.distance - b.distance || a.start - b.start)
  const used = new Set()
  for (const { field, pic } of matches) {
    if (field.url || used.has(pic)) continue
    const mime = { 137: "image/png", 255: "image/jpeg", 71: "image/gif" }[pic.bytes[0]]
    if (!mime) continue
    field.url = URL.createObjectURL(new Blob([pic.bytes], { type: mime }))
    used.add(pic)
  }
}
