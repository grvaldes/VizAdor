const assert = require("node:assert/strict")
const { chromium } = require("playwright")
const XLSX = require("../public/vendor/xlsx.full.min.js")
const { pathToFileURL } = require("node:url")

async function test() {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(4000)
    const errors = []
    page.on("pageerror", error => errors.push(error.message))
    // Simular la API sin enviar solicitudes externas en CI.
    const uf = "https://mindicador.cl/api/uf/"
    await page.route(/^https?:/, route => {
      const req = route.request()
      const date = req.url().slice(uf.length)
      if (!req.url().startsWith(uf) || !/^(01|02|03|04)-01-2024$/.test(date) ||
          req.method() !== "GET" || req.headers().referer || req.postData()) {
        errors.push("Solicitud externa inesperada")
        return route.abort()
      }
      if (date.startsWith("04")) return route.abort()
      const fecha = date.split("-").reverse().join("-") + "T03:00:00.000Z"
      const serie = date.startsWith("03") ? [] : [{ fecha, valor: date.startsWith("01") ? 36500.25 : 36501 }]
      return route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { codigo: "uf", serie } })
    })
    await page.goto(pathToFileURL("public/index.html").href)
    const bankName = await page.locator("#banks button").last().evaluate(button => button.lastChild.textContent.trim())
    await page.locator("#banks button").last().click()
    assert.equal(await page.locator("#banks button").last().getAttribute("aria-pressed"),"true")
    const book = XLSX.utils.book_new()
    for (const value of ["Inicio","Datos"]) XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([[value,123]]), value)
    const upload = (name,buffer) => page.setInputFiles("#file",{name,buffer:Buffer.from(buffer),mimeType:"application/octet-stream"})
    for (const bookType of ["xls","xlsx"]) {
      await upload("demo."+bookType,XLSX.write(book,{bookType,type:"buffer"}))
      await page.waitForSelector("#preview")
      assert.equal(await page.textContent("td"),"Inicio")
      await page.selectOption("#sheet","Datos")
      assert.equal(await page.textContent("td"),"Datos")
      assert.equal(await page.locator("#banks, #drop").count(), 0)
      assert.equal(await page.textContent("#name"), "demo." + bookType)
      assert.ok((await page.textContent(".summary")).includes(bankName))
      await page.getByRole("button", { name: "Quitar archivo" }).click()
      await page.waitForSelector("#drop")
      assert.equal(await page.locator("#preview").count(), 0)
      assert.equal(await page.locator("#banks button").last().getAttribute("aria-pressed"), "true")
      await upload("error.xls",Buffer.from("texto"))
      await page.waitForSelector("#preview",{state:"hidden"})
      await page.getByRole("status").filter({hasText:"No se pudo"}).waitFor()
    }
    await page.getByRole("button", { name: "Consorcio" }).click()
    const write = bookType => XLSX.write(book, { bookType, type: "buffer" })
    await upload("sin-hoja.xlsx", write("xlsx"))
    await page.getByRole("status").filter({hasText: "CARATULA"}).waitFor()
    const cover = XLSX.utils.aoa_to_sheet([])
    XLSX.utils.sheet_add_aoa(cover, [["Dirección"]], { origin: "AH5" })
    for (const [origin, value] of Object.entries({
      B8: "Izquierda", G8: "Inicial", AH9: "Derecha", B29: "Último", G29: "Final",
      AH8: "Sin asignar",
      B86: "Valor diario", E86: 39000.25, B5: "Solicitud", G5: 45292, B6: "Visita", G6: 45292,
      B30: "Fuera del rango"
    })) XLSX.utils.sheet_add_aoa(cover, [[value]], { origin })
    XLSX.utils.book_append_sheet(book, cover, "CARATULA")
    await page.evaluate(() => {
      const read = XLSX.read
      XLSX.read = (...args) => (window.testBook = read(...args))
    })
    for (const type of ["xls", "xlsx"]) {
      if (type === "xlsx") XLSX.utils.sheet_add_aoa(cover, [["Calle 1"]], { origin: "AO5" })
      await upload("prueba." + type, write(type))
      const field = page.getByLabel("Dirección").first()
      assert.equal(await field.inputValue(), type === "xls" ? "" : "Calle 1")
      assert.deepEqual(await page.locator("figcaption").allTextContents(), ["Fachada más representativa", "Plano Ubicación"])
      assert.equal(await page.locator("figure > figcaption.input-group-text").count(), 2)
      await page.getByRole("heading", { level: 2 }).first().waitFor()
      await page.getByRole("heading", { level: 3 }).first().waitFor()
      await page.getByRole("separator").first().waitFor()
      assert.equal(await page.getByLabel("Sin asignar").count(), 0)
      assert.equal(await page.getByLabel("Izquierda").inputValue(), "Inicial")
      assert.equal(await page.getByLabel("Último").inputValue(), "Final")
      assert.equal(await page.getByLabel("Fuera del rango").count(), 0)
      await page.getByLabel("Derecha").fill("Nueva")
      assert.equal(await page.evaluate(() => window.testBook.Sheets.CARATULA.AO9.v), "Nueva")
      await page.getByText(/Valor de la UF.*36[.]500,25/).waitFor()
      const visit = page.getByLabel("Visita", { exact: true })
      for (const [input, expected] of [
        ["02/01/2024", /Valor de la UF.*36[.]501,00/],
        ["03-01-2024", /Sin valor de UF/],
        ["04-01-2024", /No se pudo consultar/],
        ["", /Ingresa una fecha de visita/]
      ]) {
        await visit.fill(input)
        await visit.press("Enter")
        await page.getByText(expected).waitFor()
      }
      const daily = page.getByLabel("Valor diario")
      assert.equal(await daily.inputValue(), "39.000,25")
      await daily.fill("40.000,75")
      await daily.press("Enter")
      assert.equal(await page.evaluate(() => testBook.Sheets.CARATULA.E86.v), 40000.75)
      const date = page.getByLabel("Solicitud")
      assert.equal(await date.inputValue(), "01-01-2024")
      await date.fill("29-02-2024")
      await date.blur()
      assert.equal(await page.evaluate(() => testBook.Sheets.CARATULA.G5.v), 45351)
      const original = await field.inputValue()
      const color = () => field.evaluate(input => getComputedStyle(input).color)
      const initialColor = await color()
      await field.fill("Calle 2")
      assert.notEqual(await color(), initialColor)
      assert.equal(await page.evaluate(() => window.testBook.Sheets.CARATULA.AO5.v), "Calle 2")
      await field.fill(original)
      assert.equal(await color(), initialColor)
      await page.getByRole("button", { name: "Quitar archivo" }).click()
    }
    await upload("imagenes.xlsx", await withPictures(page, write("xlsx")))
    await page.waitForSelector("figure img")
    const widths = await page.locator("figure img").evaluateAll(images =>
      Promise.all(images.map(async image => { await image.decode(); return image.naturalWidth })))
    assert.deepEqual(widths, [2, 4])
    await testFields(page)
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
}
test()

async function withPictures(page, bytes) {
  const zip = XLSX.CFB.read(bytes, { type: "buffer" })
  const add = (path, data) => XLSX.CFB.utils.cfb_add(zip, "xl/" + path, Buffer.from(data))
  const sheet = XLSX.CFB.find(zip, "sheet3.xml")
  sheet.content = Buffer.from(Buffer.from(sheet.content).toString().replace("</worksheet>", '<drawing r:id="art"/></worksheet>'))
  sheet.size = sheet.content.length
  add("worksheets/_rels/sheet3.xml.rels", '<Relationships><Relationship Id="art" Target="../drawings/test.xml"/></Relationships>')
  const refs = []
  const anchors = []
  for (const [col, width] of [[23, 4], [2, 2]]) {
    const png = await page.evaluate(w => {
      const canvas = document.createElement("canvas")
      canvas.width = w
      canvas.height = 2
      return canvas.toDataURL().split(",")[1]
    }, width)
    add("media/" + col + ".png", Buffer.from(png, "base64"))
    refs.push(`<Relationship Id="p${col}" Target="../media/${col}.png"/>`)
    anchors.push(`<oneCellAnchor><from><col>${col}</col><row>56</row></from><pic><blip r:embed="p${col}"/></pic></oneCellAnchor>`)
  }
  add("drawings/test.xml", '<wsDr xmlns:r="urn:test">' + anchors.join("") + '</wsDr>')
  add("drawings/_rels/test.xml.rels", "<Relationships>" + refs.join("") + "</Relationships>")
  return XLSX.CFB.write(zip, { type: "buffer", fileType: "zip" })
}

// Compila los campos de prueba en memoria sin modificar las plantillas reales.
async function testFields(page) {
  const { build } = await import("vite")
  const [bundle] = await build({
    logLevel: "error",
    build: { write: false, lib: { entry: "tests/fields.js" } }
  })
  await page.evaluate(() => { document.body.innerHTML = '<div id="app"></div>' })
  await page.evaluate(bundle.output.find(file => file.type === "chunk").code)
  const locked = page.getByLabel("Código")
  const note = page.getByText("Revisar antecedentes", { exact: true })
  assert.equal(await note.evaluate(el => getComputedStyle(el).color), "rgb(161, 35, 69)")
  assert.equal(await note.evaluate(el => el.isContentEditable || el.matches("input, textarea")), false)
  assert.equal(await locked.isEditable(), false)
  assert.equal(await locked.inputValue(), "ABC")
  const notes = page.getByLabel("Notas", { exact: true })
  assert.equal(await page.getByLabel("Resumen").isEditable(), false)
  assert.equal(await notes.inputValue(), "Primera línea")
  await notes.scrollIntoViewIfNeeded()
  const box = await notes.boundingBox()
  const label = await page.getByText("Notas", { exact: true }).boundingBox()
  assert.ok(label.y + label.height <= box.y + 1)
  await page.mouse.move(box.x + box.width - 5, box.y + box.height - 5)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 5, box.y + box.height + 55, { steps: 5 })
  await page.mouse.up()
  assert.ok((await notes.boundingBox()).height > box.height)
  const multiline = "Primera línea\n" + "Detalle ".repeat(80)
  await notes.fill(multiline)
  assert.equal(await page.evaluate(() => cells.B15.v), multiline)
  assert.ok(await notes.evaluate(el => el.scrollWidth <= el.clientWidth && el.closest(".changed") !== null))
  await notes.fill("Primera línea")
  assert.equal(await page.locator(".changed textarea").count(), 0)
  assert.equal(await page.locator(".form-spacer:visible").count(), 2)
  const photo = await page.locator("figure").boundingBox()
  const gap = await page.locator(".form-spacer").first().boundingBox()
  const list = await page.locator(".form-item:has(select)").boundingBox()
  assert.ok(photo.x + photo.width < gap.x)
  assert.equal(photo.y, gap.y)
  assert.ok(list.y > gap.y)
  assert.ok(Math.abs(photo.y + photo.height - list.y - list.height) < 1)
  await page.setViewportSize({ width: 390, height: 800 })
  assert.equal(await page.locator(".form-spacer:visible").count(), 1)
  const mobilePhoto = await page.locator("figure").boundingBox()
  assert.ok((await page.locator("select").boundingBox()).y >= mobilePhoto.y + mobilePhoto.height)
  const select = page.getByLabel("Tipo", { exact: true })
  assert.equal(await select.inputValue(), "Anterior")
  assert.equal(await page.locator(".text-danger").count(), 1)
  await select.selectOption("Casa")
  assert.equal(await page.locator(".text-danger").count(), 0)
  assert.equal(await page.locator(".changed select").count(), 1)
  assert.equal(await page.getByLabel("Sí").isChecked(), true)
  await page.getByText("No", { exact: true }).click()
  await page.getByText("Regular", { exact: true }).click()
  assert.equal(await page.getByLabel("Sí").isChecked(), false)
  assert.equal(await page.locator(".changed input:checked").count(), 2)
  assert.deepEqual(await page.evaluate(() => [cells.B1.v, cells.B2.v, cells.B3.v]), ["Casa", "No", "Regular"])

  const input = name => page.getByLabel(name, { exact: true })
  const expected = {
    auto: "1234.50", text: "001234", integer: "1.234", decimal: "1.234,57",
    clp: "$1.234.567", uf: "1.234,50 UF", date: "02-01-1904",
    percentage: "12,50%", rut: "12.345.678-K", raw: "125.5"
  }
  for (const [name, text] of Object.entries(expected)) {
    assert.equal(await input(name).inputValue(), text, name)
  }
  const edit = async (name, value) => {
    await input(name).fill(value)
    await input(name).press("Enter")
  }
  await input("clp").focus()
  assert.equal(await input("clp").inputValue(), "1234567")
  await edit("clp", "$1.350.000")
  assert.equal(await input("clp").inputValue(), "$1.350.000")
  await edit("percentage", "15,75 %")
  await edit("date", "31-02-2024")
  await page.getByRole("alert").waitFor()
  assert.equal(await page.evaluate(() => cells.B11.v), 1)
  await edit("date", "03-01-1904")
  await edit("auto", "4567,89")
  assert.deepEqual(await page.evaluate(() => [cells.B5.v, cells.B5.z, cells.B9.v, cells.B11.v, cells.B12.v]),
    [4567.89, "0.00", 1350000, 2, 0.1575])
  await edit("clp", "1234567")
  assert.equal(await page.locator(".changed input[aria-invalid]").count(), 3)
  await edit("integer", "1,25")
  assert.equal(await page.evaluate(() => cells.B7.v), 1234)
  await input("integer").press("Escape")
  assert.equal(await input("integer").inputValue(), "1.234")
}
