# VizAdor v0.0.2

Con Node.js 24, ejecuta `npm ci` y luego `npm run build` antes del primer uso. Para trabajar en Vue, usa `npm run dev` y recarga el navegador tras cada compilación. No se necesita servidor local.

Abre `public/index.html` directamente en el navegador. Selecciona un banco y arrastra un libro .xls o .xlsx sin contraseña. Consorcio abre CARATULA y usa campos fijos en el orden de `this.fields`. Edita cada línea de `ConsorcioForm.js` para cambiar sus celdas, tipo o ancho. Las llamadas a `choice` leen las opciones de validación del archivo .xls. Sin esas reglas se muestra un campo de texto. Las imágenes flotantes se buscan en B57 y X57. Se prioriza la cobertura de la celda y luego la distancia (hasta tres celdas). Cambia el tercer argumento de cada ImageField para ajustar la ubicación. Al quitar el archivo o recargar se descartan los cambios. Para los demás bancos puedes cambiar de hoja debajo del archivo. La vista previa muestra hasta 20 filas y 10 columnas del rango utilizado. No recalcula fórmulas ni guarda cambios.

Edita `src/main.js` para cambiar los bancos de ejemplo. Conserva un identificador único por plantilla. Todo el código de public/ será visible para quienes accedan al sitio. Guarda las plantillas y cualquier correspondencia confidencial de celdas en `templates/`, fuera del sitio. Revisa los archivos preparados con `git diff --cached --name-only` antes de confirmar cambios.

## Organización del código

- `src/forms/ConsorcioForm.js` define la hoja, las imágenes y los campos. Agrega filas con `new CellTextField(this.page, "celda del título", "celda editable")`. Para otro banco, crea una subclase de `BankForm` y registra su identificador en `forms` en `src/useViewer.js`. Los mapeos compilados son públicos.
- `src/forms/FormView.vue` muestra las imágenes y los campos de cada formulario.
- `src/workbook.js` interpreta el libro y prepara los datos de la tabla.
- `src/useViewer.js` mantiene el estado reactivo de la vista y gestiona la carga de archivos.
- `src/App.vue` enlaza los controles de Bootstrap 5 con el estado de Vue 3.
- Los cambios en `src/main.js` requieren recompilar. Para `public/style.css` basta con recargar la página.
- Vite regenera `public/generated/` en cada compilación. No edites esos archivos directamente.

## UF del día de la visita

Al abrir Consorcio o confirmar un cambio de fecha en G6, se consulta automáticamente `https://mindicador.cl/api/uf/DD-MM-AAAA`. El único dato del libro enviado es la fecha. La referencia se muestra en pesos con dos decimales y no modifica E86. Sin conexión, los demás campos siguen disponibles.

## Secciones del formulario

Para mostrar texto fijo sin editar el libro, agrega `new TextField("Revisar antecedentes", { color: "#a12345", cols: 6, rows: 2 })` dentro de `this.fields`. Acepta colores CSS. Sin opciones, hereda el color del formulario y ocupa una fila completa. Usa `CellTextField` para valores vinculados a Excel.

El orden de `this.fields` determina la posición. Cada elemento ocupa `cols` de 12 columnas y `rows` filas de altura mínima. Por ejemplo, una imagen a la izquierda y dos campos a la derecha:

```js
new ImageField("Fachada", "house", "B57", { cols: 6, rows: 4 }),
new CellTextField(this.page, "A1", "B1", { cols: 6, rows: 2 }),
new CellTextField(this.page, "A2", "B2", { cols: 6, rows: 2 }),
```

En pantallas pequeñas los elementos se apilan. Las imágenes conservan su proporción y ocupan por defecto 6 columnas y 6 filas.

Dentro de `this.fields`, intercala `new Title("Carátula")`, `new Subtitle("Identificación")` y `new Separator()` entre los campos. Por defecto cada uno ocupa una fila completa y no modifica ninguna celda.

Usa `new Spacer({ cols: 6 })` para dejar media fila vacía o `new Spacer()` para reservar una fila completa. En pantallas pequeñas se ocultan los espacios parciales.

Los valores editados se muestran en azul. Al recuperar el valor original se restaura el color habitual.

Usa `new CellTextField(this.page, "A1", "B1", { cols: 6, readOnly: true })` para mostrar un valor que se pueda copiar sin editarlo. La opción también funciona con listas y botones, que muestran el valor como texto. Las fórmulas siempre son de solo lectura.

## Texto de varias líneas

Usa `new CellTextBoxField(this.page, "A1", "B1", { cols: 6, rows: 4 })` para mostrar el título encima del texto. El ancho predeterminado es de 12 columnas y la altura inicial de 4 filas. Arrastra la esquina inferior derecha para cambiar la altura. Enter inserta un salto de línea. El ajuste visual de líneas no modifica el texto de la celda. También admite `readOnly: true`.

## Formatos de celda

```js
new CellTextField(this.page, "A1", "B1", { cols: 6, format: "decimal", decimals: 2 }),
new CellTextField(this.page, "A2", "B2", { format: "clp", readOnly: true }),
```

| `format` | Ejemplo o comportamiento |
| --- | --- |
| `auto` | Predeterminado. Usa el formato del libro y conserva los valores numéricos al editar. |
| `text` | Conserva los ceros iniciales y guarda las ediciones como texto. |
| `integer` | 1.234 |
| `decimal` | 1.234,56 |
| `clp` | $1.234.567 |
| `uf` | 1.234,56 UF |
| `date` | 31-12-2026 |
| `percentage` | 12,50% equivale a 0,125 en Excel. |
| `rut` | 12.345.678-K. Formatea sin validar el dígito verificador. |
| `raw` | Valor sin formato. Para números usa punto decimal sin separadores de miles. |

La opción `decimals` controla los decimales visibles. Al editar números, usa coma decimal y punto de miles, salvo en `raw`. Enter o salir del campo confirma el cambio. Escape descarta la edición pendiente. Si aparece un error, se mantiene el último valor válido en el libro. Las fórmulas muestran el resultado almacenado en Excel y no se recalculan.

## Campos de selección

Ejemplos ficticios para `this.fields` en el formulario del banco. Las opciones son textos únicos. El ancho predeterminado es de 12 columnas.

```js
new ListField(this.page, "A1", "B1", ["Casa", "Departamento", "Oficina", "Otro"], { cols: 6 }),
new ButtonListField(this.page, "A2", "B2", ["Sí", "No"], { cols: 6 }),
new ButtonListField(this.page, "A3", "B3", ["Sí", "No", "No aplica"]),
```

Los botones admiten dos o tres opciones y permiten una sola selección. Si el libro contiene un valor fuera de la lista, se muestra una advertencia y se conserva el valor hasta que elijas otro.

## Pruebas y publicación

1. Instala Chromium con `npx playwright install chromium`.
2. Ejecuta `npm test`. La prueba genera ambos formatos en memoria. GitHub Actions también la ejecuta en solicitudes de incorporación y cambios en main.
3. Antes de publicar, abre localmente un libro real de cada banco y compara los nombres de hojas y los valores visibles con Excel. Confirma que al cambiar de archivo desaparezcan los datos anteriores.
4. Al enviar una etiqueta de versión como `v0.0.3`, GitHub Actions publica el sitio en [GitHub Pages](https://grvaldes.github.io/VizAdor/) si pasan las pruebas. Los cambios en `main` y las solicitudes de incorporación solo ejecutan las pruebas.
5. Para publicar manualmente desde `main`, usa Actions → VizAdor → Run workflow. En ambos casos se publican únicamente los archivos enumerados en `.github/workflows/pages.yml`.

La aplicación incluye SheetJS CE 0.20.3 en public/vendor/ con su licencia. No requiere servidor ni acceso a internet para leer libros.
