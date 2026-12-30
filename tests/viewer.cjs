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
    page.on("request", req => { if (!req.url().startsWith("file:")) errors.push(req.url()) })
    await page.goto(pathToFileURL("public/index.html").href)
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
      assert.ok((await page.textContent(".summary")).includes(await page.evaluate(() => bancos.at(-1).nombre)))
      await page.getByRole("button", { name: "Quitar archivo" }).click()
      await page.waitForSelector("#drop")
      assert.equal(await page.locator("#preview").count(), 0)
      assert.equal(await page.locator("#banks button").last().getAttribute("aria-pressed"), "true")
      await upload("error.xls",Buffer.from("texto"))
      await page.waitForSelector("#preview",{state:"hidden"})
      await page.getByRole("status").filter({hasText:"No se pudo"}).waitFor()
    }
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
}
test()
