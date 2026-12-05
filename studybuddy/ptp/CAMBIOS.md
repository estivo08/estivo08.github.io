# StudyBuddy PTP 2.0

Revisión posterior a las sesiones SB-807D1CFB y PLAN-C8B265FA. Esta versión integra cambios de horarios y planificador; las nuevas mejoras todavía no han sido evaluadas con participantes.

## Evidencia disponible

- Horarios, versión SB-HORARIOS-1.0.0: 4 de 5 aciertos, 600000 ms activos, sin casos incompletos. Caso 2: perfil a, que ofrece jueves, frente a requisito de martes; la respuesta correcta era c. No se infiere la causa mental del error.
- Planificador, versión SB-PLAN-1.0.0: sesión abandonada, 123288 ms activos, un plan descargado marcado incorrecto, cuatro casos sin descarga. El participante señaló que la espera le resultó larga. No cumple el protocolo de diez minutos y no permite declarar desempeño favorable del planificador.

## Cambios

1. Comparación visible de materia, modalidad, día y duración mínima. La selección de perfil no cambia automáticamente el día pedido por el usuario. Los requisitos incompatibles se muestran junto al resultado y no habilitan el paso al plan.
2. Duración mínima configurable de 30, 45, 60 o 90 minutos, con verificación del intervalo continuo.
3. Revisión de materia, objetivo, materiales y duración antes de descargar. Un cambio de campos invalida el archivo anterior hasta volver a generar. No se afirma que este control resuelva la causa exacta del plan incorrecto, que el reporte no revela.
4. El flujo práctico opera a ritmo del usuario, sin cuenta regresiva. Esto se comunica explícitamente; los bloques de diez minutos del protocolo experimental original no cambian.
5. Se preserva la suma exacta de minutos y se recupera el último plan en el mismo navegador.

## Versiones conservadas

- IUP: https://studybuddy-iup.vercel.app/ y rama studybuddy-iup-v1.
- Horarios original: https://studybuddy-horarios.vercel.app/ y rama studybuddy-experimento-v1.
- Planificador original: https://estivo08githubio.vercel.app/ y rama studybuddy-planificador-experimento-v1.
- Revisión integrada: rama studybuddy-ptp-v2, carpeta studybuddy/ptp.

## Verificación

Cuatro pruebas automáticas cubren día incompatible, límite exacto de 45 minutos, modalidad distinta, suma de la agenda y rechazo de campos incompletos. Son comprobaciones técnicas, no evidencia de validación de usuarios. Ejecutar con node --test domain.test.mjs.

## Alcance pendiente

Debe completarse la prueba cruzada de diez minutos del planificador conservando la sesión abandonada. El profesor podrá participar después en los snippets originales. La revisión integrada tiene evidencia limitada y no acredita eficacia general ni mejora de métricas respecto de la versión original.
