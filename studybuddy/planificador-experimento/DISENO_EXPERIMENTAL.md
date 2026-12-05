# StudyBuddy — Diseño experimental individual del planificador

**Versión propuesta:** `SB-PLAN-1.0.0` (aún no registrada ni validada)

**Responsable:** integrante encargado de Inicio y Plan de estudio. Este experimento evalúa únicamente el snippet del **planificador**, no la búsqueda de horarios del compañero Esteban.

## Pregunta de investigación
¿Una persona que no desarrolló el IUP puede producir y descargar de forma autónoma un plan de estudio correcto en cinco situaciones definidas, dentro de una sesión de diez minutos activos?

## Hipótesis
Con el snippet `SB-PLAN-1.0.0`, al menos cuatro de los cinco planes creados y descargados por cada participante cumplirán los cuatro requisitos del caso (materia, meta, materiales y duración), y la persona terminará cinco bloques de dos minutos activos cada uno sin ayuda del desarrollador.

## Métrica primaria — Product Performance
**Número de planes correctos descargados / 5.** Un caso cuenta como correcto cuando el participante genera un plan con todos los datos del escenario, la distribución del tiempo suma exactamente la duración especificada, y activa la descarga del archivo `.txt` durante su bloque. Un caso sin descarga es incorrecto; no se reemplazan ni completan respuestas con datos simulados.

**Criterio individual de éxito (preespecificado):** sesión finalizada, al menos 600,000 milisegundos activos y **4 o 5** casos correctos de cinco. Las sesiones abandonadas se conservan, pero no cumplen el criterio.

## Métricas secundarias
Tiempo activo por caso, tiempo hasta la primera descarga por caso, cantidad de generaciones y descargas, casos incompletos y estado de la sesión. No se consideran intención de compra, satisfacción ni interés como resultado principal.

## Diseño y procedimiento
Una prueba individual remota y autónoma con Esteban, después de que el diseño quede registrado. Un solo producto y una versión congelada, sin comparación A/B. El participante acepta la captura anónima de datos, abre la aplicación desde una computadora y realiza cinco casos consecutivos de dos minutos activos cada uno. El reloj pausa cuando la pestaña está oculta. Puede corregir un plan y volver a descargarlo antes de que termine el caso. No recibe respuestas, consejos ni ayuda del desarrollador; no utiliza IA. Al finalizar descarga un reporte JSON y toma una captura que muestre el código de sesión y los resultados. Puede comunicar errores mediante un texto adicional.

## Escenarios fijos
| Caso | Materia | Meta | Materiales | Minutos |
|---|---|---|---|---|
| 1 | Matemáticas | Resolver 5 ejercicios de ecuaciones lineales | Cuaderno y calculadora | 30 |
| 2 | Finanzas | Practicar interés compuesto con 3 ejemplos | Calculadora y apuntes | 45 |
| 3 | Programación | Resolver 2 ejercicios de funciones | Laptop y guía de ejercicios | 60 |
| 4 | Contabilidad | Registrar 4 operaciones en el libro diario | Cuaderno y catálogo de cuentas | 90 |
| 5 | Matemáticas | Repasar 6 problemas de derivadas | Formulario y cuaderno | 60 |

## Resguardo y análisis
Supabase debe guardar sesiones, actividades y respuestas en tablas separadas de la prueba de horarios. La Edge Function consulta por token aleatorio individual y genera el reporte con los registros del servidor. No se publicarán nombres, correos ni claves de recuperación. Las sesiones técnicas (`?tecnico=1`) deben llevar `is_test=true` y se excluyen del resumen de participantes. El evento de descarga comprueba que se pulsó el botón y el servidor aceptó el evento; **no confirma por sí mismo que el navegador guardó el archivo físicamente**, lo cual se comprueba aparte con el archivo de evidencia.

## Control de versión y orden obligatorio
1. Revisar, desplegar y ejecutar pruebas técnicas (marcadas como tales).
2. Congelar la versión de la prueba y **registrar este diseño experimental** con la versión y enlaces en el sistema indicado por el docente.
3. Solo después invitar a Esteban a realizar la **prueba real**.
4. Conservar el JSON y la captura de pantalla originales; no fabricar resultados ni imputar pruebas técnicas como datos de usuario.

**Estado actual:** diseño preparado, pero **no consta registro**, despliegue ni verificación de Supabase/Vercel. No hay resultados reales.