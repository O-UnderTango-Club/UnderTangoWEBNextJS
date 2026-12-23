# Invitaciones del domingo 27 de diciembre de 2026

| Evento | Pared | Enlace público | Lista privada de Pablo |
| --- | --- | --- | --- |
| Milonga en La Estación | 8146 · Galería audiovisual | [Abrir frente al flyer](https://www.undertangoclub.com/360?sala=8146&lang=es&evento=milonga) | [Milonga](https://supabase.com/dashboard/project/lqsnrqnmmeyzcnurfpos/editor/40868?schema=ut360_invitacion) |
| Tango de Imersão en Espaço Gaia Apometria | 833 · Academia | [Abrir frente a Gaia](https://www.undertangoclub.com/360?sala=833&lang=pt&evento=gaia) | [Gaia](https://supabase.com/dashboard/project/lqsnrqnmmeyzcnurfpos/editor/40872?schema=ut360_invitacion) |

La vista previa de la milonga usa el flyer del bailongo. Gaia conserva la imagen del laberinto. Para una conversación que todavía muestra la descripción anterior, se puede compartir la variante del evento. [Milonga](https://www.undertangoclub.com/360?sala=8146&lang=es&evento=milonga&v=27dic) · [Gaia](https://www.undertangoclub.com/360?sala=833&lang=pt&evento=gaia&v=27dic).

Para comprobar la vista previa sin iniciar sesión, leer la cabecera HTML que recibe el rastreador.

```sh
curl -fsS -A 'WhatsApp/2.24' 'https://www.undertangoclub.com/360?sala=8146&lang=es&evento=milonga' | sed -n '/<title>/,/<link rel="canonical"/p'
curl -fsS -A 'WhatsApp/2.24' 'https://www.undertangoclub.com/360?sala=833&lang=pt&evento=gaia' | sed -n '/<title>/,/<link rel="canonical"/p'
```

A los dos segundos de mirar el cartel aparece «¡Haceme clic!» o «Clique em mim!». Al tocar el cartel se abren las tarjetas en la pared. Las flechas de pantalla y de teclado permiten volver o avanzar. La última tarjeta pide un nombre para organizar el encuentro. En la milonga se puede elegir por separado si se comparte el nombre y si se publica el mensajito. Ambos encuentros admiten un mensaje opcional. En la milonga también se puede pedir un tema musical. La confirmación y la entrada descargable muestran el evento y su número. El PNG original del flyer está disponible en la última tarjeta, antes de registrarse, y en la despedida junto a la entrada. No acreditan pago ni garantizan ingreso. El navegador conserva en la sesión el identificador de la solicitud o el número confirmado. En la milonga, «Mandar» lleva el pedido de música a la tarjeta siguiente. «Confirmar inscripción» envía los datos y guarda una copia de la entrada en esta pestaña hasta que se cierre. Se puede descargar la entrada o el flyer, o copiar el enlace directo sin datos personales.

## Paredes del bailongo

Los enlaces abren la sala 814 mirando la pared. Cada pared permite copiar su propio enlace.

| Pared | Contenido |
| --- | --- |
| [8141](https://www.undertangoclub.com/360?sala=8141&lang=es) | Asistencia breve. Comparte el mismo registro de 8146. La lista muestra solo los nombres o alias autorizados y un número de fila independiente. |
| [8144](https://www.undertangoclub.com/360?sala=8144&lang=es) | Mural sin firma. El lápiz abre el campo para publicar. También aparecen los mensajitos de 8146 cuando el visitante elige publicarlos. |
| [8147](https://www.undertangoclub.com/360?sala=8147&lang=es) | Pedidos musicales públicos. El enlace superior lleva a 8141. |

En 8146 las dos casillas de publicación son opcionales y empiezan desmarcadas. El número de entrada, el pedido musical de la invitación y los registros anteriores siguen siendo privados. En 8141 se puede confirmar asistencia aunque se elija mantener el nombre en privado. La pestaña conserva un identificador de solicitud compartido entre los dos accesos. «Anotar a otra persona» inicia una inscripción independiente en un dispositivo compartido.

Las posiciones públicas se calculan sobre los nombres autorizados con un orden independiente y pueden cambiar al incorporarse otra persona. El mural devuelve únicamente textos en otro orden aleatorio estable, sin fecha ni firma. Los pedidos musicales de 8147 se publican por consentimiento propio. Las lecturas traen hasta 50 filas de la pared elegida. Cada pared abierta se actualiza con la consulta existente de la sala visible.

En el SQL Editor privado, la organización puede revisar los consentimientos del evento en `ut360_invitacion.board_posts` y retirar una publicación conservando la auditoría. Para una retirada, comprobar primero el ambiente, tipo y referencia y luego completar estos parámetros de la sentencia.

```sql
update ut360_invitacion.board_posts
set withdrawn_at = now()
where scope = 'live' and kind = :tipo and ref = :referencia and withdrawn_at is null;
```

Para archivar juntas las tres paredes se puede ejecutar `select ut360_invitacion.set_lists('live', false)`. También se cierran al terminar el evento. Las inscripciones privadas y las constancias conservan su numeración.

## Consultar y archivar

Las vistas requieren acceso al proyecto **UnderTango — Sistema Operativo** de Supabase. Las listas muestran únicamente inscripciones `live`. Esta consulta en el SQL Editor también permite elegir un evento. Usar `'gaia'` para Foz.

```sql
select numero, fecha at time zone 'America/Argentina/Buenos_Aires' as hora_local,
       nombre, comentario, tema
from ut360_invitacion.asistentes
where evento = 'milonga'
order by numero;
```

El cierre automático libera las paredes a las 00 h del lunes 28 de diciembre, hora de Puerto Iguazú y Foz. Para retirar antes una invitación, ejecutar **solo su sentencia**. Los registros siguen disponibles. La apertura vuelve a comprobar que la pared está vacía y que el evento está vigente.

```sql
select ut360_invitacion.set_active('live', '8146', false);
select ut360_invitacion.set_active('live', '833', false);
```

## Aviso privado

En la misma transacción que asigna el número se crea un único aviso por evento e inscripción. Vercel lo despacha tras el commit por el receptor de Apps Script existente. El cuerpo del aviso a Pablo contiene únicamente el número, la hora y el enlace privado a la lista del evento. Un reenvío del mismo identificador conserva el número original. El receptor reserva el identificador antes de enviar. Si el proveedor devuelve un resultado incierto, la revisión es manual. Al restaurar la base en otro proyecto se deben revisar los enlaces de las vistas en el receptor.

```sql
select event_type, entrada, created_at, state
from ut360_wall.mail_events
where event_type in ('milonga','gaia') and entrada is not null
order by created_at;
```

Cada evento y ambiente tiene numeración propia. Staging utiliza una credencial separada. Las pruebas de navegador crean registros en PostgreSQL local desechable, con el catálogo público observado. Las dos invitaciones rechazan solicitudes explícitas de prueba en producción. Pablo puede confirmar su asistencia real a la milonga desde el navegador del panel. Gaia conserva su regla para el personal. El visitante solo recibe el número. Las tablas tienen RLS y se deniega el acceso directo a tablas y vistas para los roles web. El límite de solicitudes utiliza una etiqueta diaria HMAC. La aplicación no guarda la IP ni recoge correo o teléfono de visitantes.

El diagnóstico de producción reserva un aviso sin inscripción y devuelve la disponibilidad del canal sin enviar correo. El historial de avisos usa `entrada is not null` para excluir esos diagnósticos. Una inscripción de evento y una voz orgánica en las paredes son acciones distintas. Para la primera voz revisada se mantiene la consulta privada.

```sql
select wall, created_at, reviewed_at
from ut360_wall.review
where scope='live' and verdict='visitor' and reviewed_at is not null
  and withdrawn_at is null
order by created_at limit 1;
```

Pruebas de regresión del recorrido y las dos invitaciones:

```sh
node scripts/test-360.cjs
PGLITE_MODULE=/ruta/a/pglite/dist/index.js node scripts/test-pared828-aviso.mjs
```

[Flyer en la pared de la milonga](milonga-pared.jpg) · [Horarios de la milonga](milonga-tarjeta.jpg) · [Gaia en su pared](gaia-pared.jpg) · [Horário de Gaia](gaia-horario.jpg) · [Formulario móvil de Gaia](gaia-movil.jpg).
