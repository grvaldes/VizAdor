import { shallowReactive } from "vue"

import { cellText, parseValue } from "./formatters"

const sheets1904 = new WeakSet()

class FormElement {
  constructor({ cols = 12, rows = 1 } = {}) {
    this.cols = cols
    this.rows = rows
  }
}

class Heading extends FormElement {
  constructor(text, layout) {
    super(layout)
    this.text = text
  }
}

export class Title extends Heading {}
export class Subtitle extends Heading {}
export class Separator extends FormElement {}
export class Spacer extends FormElement {}

export class TextField extends FormElement {
  constructor(text, { color = "inherit", ...layout } = {}) {
    super(layout)
    this.text = text
    this.color = color
  }
}

export class ImageField extends FormElement {
  constructor(title, icon, cell, layout = {}) {
    super({ cols: 6, rows: 6, ...layout })
    this.title = title
    this.icon = icon
    this.cell = cell
  }
}

export class CellTextField extends FormElement {
  constructor(page, labelCell, valueCell, { readOnly = false, format = "auto", decimals, ...layout } = {}) {
    super(layout)
    this.locked = readOnly
    this.page = page
    this.labelCell = labelCell
    this.valueCell = valueCell
    this.format = format
    this.decimals = decimals
    this.date1904 = sheets1904.has(page)
    this.original = page[valueCell]
    this.originalInput = cellText(this.original, this, true)
  }

  get changed() {
    return this.page[this.valueCell] !== this.original
  }

  get formattedInput() {
    return this.format !== "text" && (this.format !== "auto" || this.original?.t === "n")
  }

  get editValue() {
    return cellText(this.page[this.valueCell], this, true)
  }

  get readOnly() {
    return this.locked || Boolean(this.page[this.valueCell]?.f)
  }

  get label() {
    return XLSX.utils.format_cell(this.page[this.labelCell]) || this.valueCell
  }

  get value() {
    return cellText(this.page[this.valueCell], this)
  }

  set value(text) {
    this.commit(text)
  }

  commit(text) {
    if (this.readOnly || text === this.editValue) return ""
    const parsed = parseValue(text, this)
    if (text === this.originalInput || (!parsed.error && parsed.v === this.original?.v)) {
      if (this.original) this.page[this.valueCell] = this.original
      else delete this.page[this.valueCell]
      return ""
    }
    if (parsed.error) return parsed.error

    // Conservar formato y metadatos, descartando el texto en caché de Excel.
    const cell = { ...this.original, ...parsed }
    delete cell.w
    delete cell.h
    delete cell.r
    XLSX.utils.sheet_add_aoa(this.page, [[cell]], { origin: this.valueCell })
    return ""
  }
}

export class CellTextBoxField extends CellTextField {
  constructor(page, labelCell, valueCell, options = {}) {
    super(page, labelCell, valueCell, { rows: 4, ...options })
  }
}

export class ListField extends CellTextField {
  constructor(page, labelCell, valueCell, options, layout) {
    super(page, labelCell, valueCell, layout)
    if (!Array.isArray(options) || !options.length ||
        options.some(item => typeof item !== "string" || !item.trim()) ||
        new Set(options).size !== options.length) {
      throw new TypeError(`${valueCell}: usa opciones de texto únicas y no vacías.`)
    }
    this.options = [...options]
  }

  get value() {
    return super.value
  }

  set value(choice) {
    if (this.options.includes(choice)) super.value = choice
  }

  get unmatched() {
    return Boolean(this.value && !this.options.includes(this.value))
  }
}

export class ButtonListField extends ListField {
  constructor(...args) {
    super(...args)
    if (![2, 3].includes(this.options.length)) {
      throw new RangeError(`${this.valueCell}: los botones requieren dos o tres opciones.`)
    }
  }
}

export class BankForm {
  fields = []

  get images() {
    return this.fields.filter(field => field instanceof ImageField)
  }

  constructor(book, sheet) {
    this.sheet = sheet
    this.page = book.Sheets[sheet]
    if (!this.page) throw new MissingSheetError(`El libro no contiene la hoja «${sheet}». Revisa la plantilla seleccionada.`)
    this.page = shallowReactive(this.page)
    if (book.Workbook?.WBProps?.date1904) sheets1904.add(this.page)
  }
}

export class MissingSheetError extends Error {}
