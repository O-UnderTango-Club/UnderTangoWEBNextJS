# Aviso privado de la pared 828

La extensión a todas las paredes libres está documentada en [Paredes de Ø360](./paredes-libres-360.md). Esta página registra el piloto 828.

Una publicación confirmada en la base de producción crea un evento privado en la misma transacción. Al recibir la confirmación del commit, el servidor inicia el envío inmediatamente y Vercel mantiene la tarea en ejecución después de responderle al visitante. Un recibo privado de un solo evento autoriza la entrega. Sólo entonces reutiliza el Apps Script de inscripciones con el evento propio `wall828.published`. Pablo recibe la hora argentina y el enlace a la pared. El texto, el alias y los datos de conexión quedan fuera del correo. Ni una visita ni una publicación en staging disparan el envío.

La recepción del correo abre la revisión. La señal orgánica sigue requiriendo que una persona descarte a Pablo, al equipo y a QA. En el editor SQL privado del proyecto operativo, los eventos de diagnóstico tienen `note_id is null`. En ellos, `sent` significa que el remitente confirmó la configuración sin enviar correo. En un evento de publicación, `sent` significa que MailApp aceptó el envío. El proveedor decide la entrega a la bandeja.

```sql
select id, note_id is null as diagnostico, created_at, attempted_at, finished_at, state
from ut360_wall.mail_events order by created_at desc;
```

Ante un fallo, el evento conserva su ID. Una lectura posterior de la misma pared recupera automáticamente los eventos pendientes, con un máximo de cuatro intentos. El receptor reserva el ID antes de enviar. Si MailApp devuelve un resultado ambiguo, la reserva evita el duplicado y el equipo comprueba la bandeja antes de intervenir.

Para un diagnóstico privado, insertá una fila con valores por defecto en `ut360_wall.mail_events`. La función administrativa `ut360_wall.lease_mail(id,true)` devuelve el ID y un recibo efímero. Enviá ese objeto por POST a `https://www.undertangoclub.com/api/pared360/aviso` y comprobá el estado en la tabla. HTTP 202 indica que Vercel recibió la solicitud. El diagnóstico verifica el mismo servidor y el mismo remitente, consulta la cuota de correo y termina antes del envío. No escribe en la pared. Un evento real con estado `failed` se puede recuperar por el mismo procedimiento con su propio ID. El recibo pertenece exclusivamente a ese evento y se invalida al terminar.

El receptor se mantiene en `scripts/pared828-aviso.gs`. La URL y la capacidad siguen en el servidor. El verificador del receptor es el SHA-256 del token exclusivo para correo derivado con HMAC-SHA-256 de la capacidad de producción y la etiqueta `ut360-wall-828/email-event/v1`. Al rotar la capacidad, actualizá también ese verificador en Apps Script.
