# Aviso privado de la pared 828

Una publicación confirmada en la base de producción crea un evento privado en la misma transacción. Después del commit, pg_net despierta el endpoint del dominio oficial. El servidor comprueba la capacidad de producción y el recibo de uso limitado del evento. Sólo entonces reutiliza el Apps Script de inscripciones con el evento propio `wall828.published`. Pablo recibe la hora argentina y el enlace a la pared. El texto, el alias y los datos de conexión quedan fuera del correo. Ni una visita ni una publicación en staging disparan el envío.

La recepción del correo abre la revisión. La señal orgánica sigue requiriendo que una persona descarte a Pablo, al equipo y a QA. En el editor SQL privado del proyecto operativo, los eventos de diagnóstico tienen `note_id is null`. En ellos, `sent` significa que el remitente confirmó la configuración sin enviar correo. En un evento de publicación, `sent` significa que MailApp aceptó el envío. El proveedor decide la entrega a la bandeja.

```sql
select id, note_id is null as diagnostico, created_at, attempted_at, finished_at, state
from ut360_wall.mail_events order by created_at desc;
```

Si falla un envío, el evento conserva su ID. Para reintentar un evento `failed` o uno que quedó en tránsito más de dos minutos, el equipo puede ejecutar `select ut360_wall.queue_mail('<id revisado>');`. El receptor reserva el ID en propiedades privadas antes de enviar. Si MailApp devuelve un resultado ambiguo, la reserva evita el duplicado y el equipo comprueba la bandeja antes de intervenir. Un diagnóstico privado se crea insertando una fila con valores por defecto en `ut360_wall.mail_events` y pasando su ID a `queue_mail`. Esto no escribe en la pared.

El receptor se mantiene en `scripts/pared828-aviso.gs`. La URL y la capacidad siguen en el servidor. El verificador del receptor es el SHA-256 del token exclusivo para correo derivado con HMAC-SHA-256 de la capacidad de producción y la etiqueta `ut360-wall-828/email-event/v1`. Al rotar la capacidad, actualizá también ese verificador en Apps Script.
