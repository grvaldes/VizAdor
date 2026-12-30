# VizAdor v0.0.1

Con Node.js 24, ejecuta `npm ci` y luego `npm run build` antes del primer uso. Para trabajar en Vue, usa `npm run dev` y recarga el navegador tras cada compilación. No se necesita servidor local.

Abre `public/index.html` directamente en el navegador. Selecciona un banco y arrastra un libro .xls o .xlsx sin contraseña. Cambia de hoja debajo del archivo. La vista previa muestra hasta 20 filas y 10 columnas del rango utilizado. No recalcula fórmulas, muestra fotos ni guarda cambios.

Edita `public/bancos.js` para cambiar los bancos de ejemplo. Conserva un identificador único por plantilla. Por ahora la selección solo identifica el banco en la vista previa. Todo el código de public/ será visible para quienes accedan al sitio. Guarda las plantillas y cualquier correspondencia confidencial de celdas en `templates/`, fuera del sitio. Revisa los archivos preparados con `git diff --cached --name-only` antes de confirmar cambios.

## Organización del código

- `src/workbook.js` interpreta el libro y prepara los datos de la tabla.
- `src/useViewer.js` mantiene el estado reactivo de la vista y gestiona la carga de archivos.
- `src/App.vue` enlaza los controles de Bootstrap 5 con el estado de Vue 3.
- `public/bancos.js` y `public/style.css` se pueden editar sin recompilar. Basta con recargar la página.
- Vite regenera `public/generated/` en cada compilación. No edites esos archivos directamente.

## Pruebas y publicación

1. Instala Chromium con `npx playwright install chromium`.
2. Ejecuta `npm test`. La prueba genera ambos formatos en memoria. GitHub Actions también la ejecuta en solicitudes de incorporación y cambios en main.
3. Antes de publicar, abre localmente un libro real de cada banco y compara los nombres de hojas y los valores visibles con Excel. Confirma que al cambiar de archivo desaparezcan los datos anteriores.
4. En GitHub, selecciona GitHub Actions en Settings → Pages. En Actions → VizAdor, ejecuta Run workflow sobre main. Tras pasar las pruebas, se publican solo los archivos enumerados en .github/workflows/pages.yml.

La aplicación incluye SheetJS CE 0.20.3 en public/vendor/ con su licencia. No requiere servidor ni acceso a internet para leer libros.
