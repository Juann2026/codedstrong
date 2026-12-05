# CODEDSTRONG — revisión de idioma

Esta revisión conserva la arquitectura y los sistemas originales del proyecto. Se corrigieron cadenas visibles del HUD y de los paneles de exploración de Tierra, Marte y Luna, mensajes de interacción y objetivos de misión que permanecían en español al seleccionar inglés. También se amplió el traductor de etiquetas de escenarios y se mantuvieron las traducciones del modo Información y del selector de modos existentes.

## Validación realizada

- Transpilación sintáctica TypeScript/TSX de los 99 archivos fuente: correcta, sin errores de sintaxis.
- No se pudo ejecutar `npm run build`, `npm run lint` ni las pruebas de navegador porque la instalación de dependencias no terminó dentro del tiempo disponible en este entorno. Por lo tanto, no se certifica una compilación integral.

## Alcance pendiente

Los nombres propios, topónimos, términos científicos y descripciones extensas de los catálogos pueden conservar su denominación original cuando corresponde; algunos textos descriptivos de datos científicos requieren una revisión editorial bilingüe adicional. No se modificaron los valores físicos ni los identificadores internos para evitar alterar la simulación.
