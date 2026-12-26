# Mensajes en las paredes libres de Ø360

En cualquier sala de Ø360, buscá una pared con **Dejá un mensaje**. Tocala, escribí hasta 140 caracteres y elegí un alias o dejalo vacío. Marcá el consentimiento y tocá **Publicar gratis**. Otra persona puede leer la nota en esa misma pared y reportarla. Quien publica puede tocar la gorra flotante para abrir la página de contribuciones habitual.

El catálogo consultado el 22 de diciembre de 2026 tiene 519 paredes habilitadas en 71 salas. El recorrido completo cuenta con 84 salas, 81 puertas laterales y 591 superficies de exposición. De estas últimas, 41 tienen usos fijos o reservados y 31 exhiben obras asignadas por el catálogo. Las galerías 29 y 40 están reservadas para sus muestras y las salas 81 y 86 tienen todas sus paredes asignadas. Los techos, pisos, accesos, espejos y sus llaves conservan sus propias acciones. La página del museo familiar está en `/zielinski`.

El servidor consulta la selección pública al leer y al publicar. La lista se calcula por sala con las mismas prioridades físicas que el recorrido, incluidas las asignaciones de grupo y las puertas expandidas. Cuando entra una obra, el texto anterior queda en el historial y la obra ocupa la superficie. Cada visita pide el estado de las paredes libres en una sola lectura por sala. Se actualiza cada 30 segundos mientras la pestaña está visible. Una sala completamente ocupada no consulta el estado de mensajes. La tabla admite una sola nota visible por pared y entorno.

## Gaia Apometria · Sala 836

La sala 836 se abre desde Academia (83). Las obras del museo ocupan 8361–8364 y 8367; el acceso a la invitación de la clase del domingo ocupa 8365 y usa el enlace vigente de 833. No se almacena una segunda inscripción. El mural de mensajes (8366) usa la misma publicación moderada, con consentimiento, alias opcional y una nota visible por pared. La pared 8368 proyecta el Short «Tango no Gaia» de YouTube proporcionado por el profesor. El contenido del museo está en portugués.

## Pruebas en staging

Dos perfiles independientes de Chromium recorrieron el servidor Next de la rama en un staging aislado con PostgreSQL (PGlite), las migraciones de la rama y el catálogo público de Supabase. Se publicó sin alias en 364 y desde móvil con alias en 8146. El otro perfil leyó ambos textos. La prueba de 364 también ejercitó segundo envío a pared ocupada, reporte, recarga, foco, salida y la gorra. Una navegación al museo verificó la ausencia del editor de Ø360.

En la traza de red de Chromium, entrar en 36 hizo una consulta de sala. Al adelantar el reloj un intervalo con el estado de pestaña oculta hubo cero. Volver a mostrarla hizo una consulta. Entrar en 86, con todas sus paredes asignadas, hizo cero consultas de mensajes. El aviso por correo parte de la transacción de publicación y funciona con la pestaña cerrada.

[Mensaje y gorra en 364](./paredes-libres/364-gorra.jpg) · [Editor móvil en 8146](./paredes-libres/8146-movil.jpg)

## Curaduría y edición de Pablo

Pablo puede seguir asignando obras desde el catálogo existente. Para editar un texto de pared por encargo suyo desde el chat, administración usa el SQL Editor del proyecto operativo, con el muro, texto y firma que indique. El SQL se ejecuta como personal autorizado. La siguiente invocación es una plantilla parametrizada.

```sql
select ut360_wall.curate(:entorno, :pared, :id_visible_esperado, :texto, :alias);
```

En una pared vacía se pasa NULL como ID esperado. Si ya hay una nota, el operador obtiene su ID de la revisión privada y verifica la instrucción de Pablo. La función conserva la versión anterior, identifica la nueva como interna y comprueba que la pared sigue libre de obras. El cambio se cancela si llegó una nota distinta entre lectura y confirmación. La misma vía sirve para las paredes de cuatro cifras. El formulario público está reservado a visitantes.

## Primera voz y avisos

En el SQL Editor del proyecto `lqsnrqnmmeyzcnurfpos`, la siguiente consulta devuelve la primera publicación revisada como visita auténtica. Para ver la bandeja de candidatas, sustituí `verdict = 'visitor'` por `verdict is null`. El equipo puede retirar datos íntimos o abuso por ID. La revisión emplea la vista privada y el procedimiento del piloto. [Revisión y retirada](./pared-828.md#revisión-privada)

```sql
select wall, created_at, reviewed_at
from ut360_wall.review
where scope = 'live' and withdrawn_at is null and verdict = 'visitor'
order by created_at, id
limit 1;
```

Cada publicación de visitante inicia un aviso privado al confirmarse la transacción. El asunto identifica la pared. El cuerpo lleva la hora argentina y el enlace. Un identificador interno deduplica los reintentos. El envío señala una candidata. La confirmación de una primera voz requiere revisión humana para excluir al dueño, el equipo y QA. Si el proveedor devuelve un resultado incierto, administración revisa el evento antes de cualquier reenvío. [Entrega y diagnóstico privados](./pared-828-aviso.md)

El checkout sigue en la página de contribuciones existente. La decisión sobre una próxima interacción espera a la primera voz confirmada.
