# StudyBuddy

IUP para encontrar compañeros de estudio, comparar horarios y preparar una sesión.

## Versiones

- `iup/`: IUP inicial con cuatro secciones. Fuente conservada en la rama `studybuddy-iup-v1`.
- `snippet/`: experimento individual de Esteban Espinosa. Versión `SB-HORARIOS-1.0.0`.
- `supabase/`: esquema y Edge Function del experimento. No hay claves secretas en el código.
- `docs/`: diseño experimental y guía de ejecución.
- PTP: pendiente de evidencia real; no se ha creado ni se declaran resultados de validación.

## Uso

El IUP funciona abriendo `iup/index.html`. Para el snippet, publica `snippet/` en Vercel como sitio estático, sin comando de construcción. Su API ya está desplegada en el proyecto Supabase `studybuddy-experimento`.

El participante acepta la captura de datos y resuelve cinco casos de dos minutos activos cada uno. Cambiar de pestaña pausa el reloj. Puede cambiar su respuesta dentro de cada bloque. La calificación solo se muestra al terminar. Los casos sin respuesta siguen en el denominador de cinco.

Los reportes individual y comparativo se consultan después de finalizar. La sesión se recupera en el mismo navegador. Descargar JSON conserva la evidencia individual; CSV conserva la comparación. No compartas la clave de sesión guardada por el navegador.

`?tecnico=1` activa cinco bloques de tres segundos para revisión técnica. Sus sesiones llevan `is_test=true` y quedan fuera del comparativo. No se consideran pruebas con usuarios ni evidencia para las conclusiones.

## Antes de probar con el compañero

1. Registrar URL del IUP, enlace de GitHub y documento experimental en el formulario del profesor.
2. Confirmar acceso al IUP y al snippet desde otro navegador. El IUP original de ChatGPT está privado; publicar `iup/` en Vercel dará una URL distinta para entregar.
3. Trabajar dos secciones por integrante y registrar cambios reales. No se atribuyen al compañero aportaciones que todavía no haya realizado.
4. Abrir este proyecto en Google Antigravity, revisar el código y registrar allí las modificaciones que hagan; la asistencia en esta conversación no acredita uso de Antigravity.
5. Conservar la versión experimental. Correcciones posteriores al inicio de la validación requieren nueva versión y nuevo registro; no mezclar resultados.

## Reparto propuesto

Esteban: búsqueda y comparación de horarios. Compañero: inicio y plan de estudio. El compañero deberá seleccionar un snippet diferente y redactar su propio diseño.

## Despliegue y datos

Vercel: dos proyectos independientes con raíces `studybuddy/iup` y `studybuddy/snippet` si se importa desde este repositorio. Supabase: tablas `sb_sessions`, `sb_tasks`, `sb_events`. RLS está activado y no hay acceso directo para anon/authenticated. La Edge Function autoriza cada sesión con una clave aleatoria cuyo hash está en la base de datos. El reporte comparativo muestra métricas anónimas de sesiones reales de la misma versión, incluyendo sesiones parciales y en curso. La clave pública en `snippet/config.js` es publicable; nunca añadir una clave secreta ahí.

Pruebas: `npm test`. No requiere instalar dependencias. La prueba técnica de navegador comprobó creación de sesión, registro de selección, cierre automático, reporte individual y exclusión del comparativo. No se han ejecutado pruebas con el compañero o profesor.
