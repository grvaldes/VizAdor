import { visitUfField } from "./visitUf"
import { xlsLists } from "./xlsLists"
import {
  BankForm, ImageField, CellTextField, CellTextBoxField, ListField, ButtonListField,
  Title, Subtitle, Separator, Spacer, TextField
} from "./BankForm"

export class ConsorcioForm extends BankForm {
  constructor(book) {
    super(book, "CARATULA")
    // El control se define aquí. Solo las opciones provienen del libro abierto.
    const lists = xlsLists(book, this.sheet)
    const choice = (Control, title, cell, layout) => {
      const { r, c } = XLSX.utils.decode_cell(cell)
      const rule = lists.find(item => r >= item.top && r <= item.bottom && c >= item.left && c <= item.right)
      if (!rule || this.page[cell]?.f) return new CellTextField(this.page, title, cell, layout)
      if (Control === ButtonListField && ![2, 3].includes(rule.options.length)) {
        return new ListField(this.page, title, cell, rule.options, layout)
      }
      return new Control(this.page, title, cell, rule.options, layout)
    }

    const visit = new CellTextField(this.page, "B6", "G6", { cols: 6, format: "date" })
    this.fields = [
      new Title("PROPIEDAD"),
      new Subtitle("Fechas y valores"),
      new CellTextField(this.page, "AH5", "AO5", { cols: 6 }),  // No Tinsa
      new ImageField("Fachada más representativa", "house", "B57", { cols: 6, rows: 6 }),
      new CellTextField(this.page, "B5", "G5", { cols: 6, format: "date" }),    // Fecha solicitud
      visit,
      visitUfField(visit, { cols: 6 }),
      new TextField("", {cols: 6}),
      new TextField("", {cols: 6}),

      new CellTextField(this.page, "B86", "E86", { cols: 6, format: "decimal", decimals: 2 }),  // Valor UF día
      new ImageField("Plano Ubicación", "map", "X57", { cols: 6, rows: 6 }),
      new CellTextField(this.page, "AN81", "AN85", { cols: 6, format: "uf", readOnly: true }),  // Valor en UF
      new CellTextField(this.page, "AS81", "AS85", { cols: 6, format: "clp", readOnly: true }),  // Valor en pesos
      new TextField("", {cols: 6}),
      new TextField("", {cols: 6}),
      new TextField("", {cols: 6}),


      new Separator(),
      new Subtitle(" Tasador y Visador"),
      new CellTextField(this.page, "B29", "G29", { cols: 6 }),    // Tasador
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B28", "G28", { cols: 6 }),    // Visador
      new CellTextField(this.page, "V28", "W28", { cols: 6 }),    // Visador mail

      new Separator(),
      new Subtitle("Descripción"),
      new CellTextBoxField(this.page, "B31", "B32", { cols: 12, rows: 12 }),      // Descripcion

      new Separator(),
      new Subtitle("Antecedentes generales"),
      new CellTextField(this.page, "B8", "G8", { cols: 6 }),                  // Motivo
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B9", "G9", { cols: 6 }),                  // Cliente
      new CellTextField(this.page, "T9", "V9", { cols: 6, format: "rut" }),   // RUT
      new CellTextField(this.page, "B11", "G11", { cols: 6 }),                // Propietario
      new CellTextField(this.page, "T11", "V11", { cols: 6, format: "rut" }), // RUT
      new CellTextField(this.page, "B10", "G10", { cols: 6 }),                // Ejecutivo
      new Spacer({ cols: 6 }),
      choice(ListField, "B12", "G12", { cols: 6 }),                           // Tipo propiedad
      new Spacer({ cols: 6 }),
      choice(ListField, "B13", "G13", { cols: 6 }),                           // Destino SII
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B14", "G14", { cols: 6 }),                // Avaluo SII
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B16", "G16", { cols: 6 }),                // Deuda
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B17", "G17", { cols: 6 }),                // Calle
      new CellTextField(this.page, "U17", "X17", { cols: 6 }),                // No
      new CellTextField(this.page, "B18", "G18", { cols: 6 }),                // Loteo
      new CellTextField(this.page, "T18", "X18", { cols: 6 }),                // No depto
      new CellTextField(this.page, "B19", "G19", { cols: 6 }),                // Comuna
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B20", "G20", { cols: 6 }),                // Region
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B22", "G22", { cols: 6 }),                // Estacionamiento
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B23", "G23", { cols: 6 }),                // Bodega
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B25", "G25", { cols: 6 }),                // Rol
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "B26", "G26", { cols: 6 }),                // Roles OOCC
      new Spacer({ cols: 6 }),

      new Separator(),
      new Subtitle("Antecedentes técnicos"),
      choice(ButtonListField, "AH9", "AO9", { cols: 6 }),                         // Ocupante
      new Spacer({ cols: 6 }),
      choice(ButtonListField, "AH10", "AO10", { cols: 6 }),                       // Estado ocupacion
      new Spacer({ cols: 6 }),
      choice(ListField, "AH11", "AO11", { cols: 6 }),                             // SEC
      new Spacer({ cols: 6 }),
      choice(ButtonListField, "AH12", "AO12", { cols: 6 }),                       // Expropiacion
      new Spacer({ cols: 6 }),
      choice(ButtonListField, "AH13", "AO13", { cols: 6 }),                       // Afectacion
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "AH15", "AO15", { cols: 6 }),                  // Ano construccion
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "AH16", "AO16", { cols: 6 }),                  // Vida util
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "AH17", "AO17", { cols: 6, readOnly: true }),  // Vida util remanente
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "AH18", "AO18", { cols: 6 }),                  // Recepcion final
      new Spacer({ cols: 6 }),
      new CellTextField(this.page, "AH19", "AO19", { cols: 6 }),                  // Permiso edificacion
      new Spacer({ cols: 6 }),
      choice(ButtonListField, "AH20", "AO20", { cols: 6 }),                       // DFL2
      new Spacer({ cols: 6 }),
      choice(ButtonListField, "AH21", "AO21", { cols: 6 }),                       // Prendas
      new Spacer({ cols: 6 }),
      choice(ButtonListField, "AH22", "AO22", { cols: 6 }),                       // Adobe
      new Spacer({ cols: 6 }),
      choice(ButtonListField, "AH23", "AO23", { cols: 6 }),                       // Ampliaciones
      new Spacer({ cols: 6 }),
      choice(ButtonListField, "AH24", "AO24", { cols: 6 }),                       // Copropiedad
      new Spacer({ cols: 6 }),
      choice(ListField, "AH27", "AO27", { cols: 6 }),                             // Calidad
      new Spacer({ cols: 6 }),
      choice(ListField, "AH28", "AO28", { cols: 6 }),                             // Conservacion
      new Spacer({ cols: 6 }),
    ]
  }
}
