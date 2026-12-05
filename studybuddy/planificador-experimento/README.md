# StudyBuddy — Planificador experimental

Snippet individual, separado del experimento de horarios de Esteban. Versión propuesta `SB-PLAN-1.0.0`.

## Publicación (pendiente)

1. Crear el esquema en Supabase ejecutando `schema.sql` en el SQL Editor del proyecto autorizado.
2. Desplegar la Edge Function `studybuddy-plan-v1` usando `index.ts` y `domain.mjs`, dentro de `supabase/functions/studybuddy-plan-v1/`. Reutilizar las variables de entorno seguras de Supabase (`SUPABASE_URL` y clave **secreta** del backend). Nunca publicar estas claves en el navegador o GitHub.
3. Definir en `config.js` la URL real de la Edge Function y la clave **publicable** del proyecto (según la configuración de autenticación). Confirmar `GET /health` y una prueba técnica completa.
4. Crear el proyecto estático Vercel a partir de `studybuddy/planificador-experimento/`, sin build, y confirmar que la página abre en un navegador distinto del desarrollador.
5. Comprobar, en Supabase, que la sesión técnica crea filas correctas en `sb_plan_sessions`, `sb_plan_tasks`, `sb_plan_events`; confirmar reportes JSON y CSV, y exclusión de sesiones técnicas de la comparación.
6. **Registrar el diseño experimental** de `DISENO_EXPERIMENTAL.md` antes de invitar a Esteban. No ejecutar pruebas reales antes del registro.

## Verificación local

`node --test domain.test.mjs` comprueba cálculos y casos. Estas pruebas locales no prueban la conexión real con Supabase ni Vercel.

## Evidencia final del participante

Descargar `StudyBuddy_PLAN-XXXXXXXX.json` y capturar la pantalla de resultados donde figure `PLAN-XXXXXXXX`. La prueba real dura cinco bloques de dos minutos activos. El reporte contabiliza el clic en descargar (registrado por el backend), no la existencia física del archivo; comprobar también los cinco `.txt` descargados.

## Protección del trabajo de Esteban

Este snippet vive en su propio directorio, usa tablas `sb_plan_*` y una Edge Function aparte. No modificar `studybuddy/snippet/`, `studybuddy/supabase/functions/studybuddy-horarios-v1/` ni las tablas `sb_*` originales.
