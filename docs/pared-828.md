# Primera voz en la pared 828

La extensión a todas las paredes libres está documentada en [Paredes de Ø360](./paredes-libres-360.md). Esta página registra el piloto 828.

En Ø 360, entrá por **8 → 82 (Moda) → pared 828**. También podés abrir [/360?sala=828&lang=es](https://www.undertangoclub.com/360?sala=828&lang=es). Tocá la pared, escribí, elegí un alias o dejalo en blanco, marcá el consentimiento y presioná **Publicar gratis**. El texto se pinta en la misma pared. Al tocarlo, otra persona ve la firma y puede reportarlo. La gorra ofrece el aporte libre o la membresía de la página existente.

El piloto admite una publicación visible en esa pared. Si el catálogo de Moda cambia, Supabase suspende lecturas y envíos del piloto hasta revisar la nueva selección. El mapa explícito y los portales del techo siguen disponibles.

## Evidencia de staging

Dos perfiles independientes de Chromium recorrieron la ruta real con el servidor Next de la rama y Supabase alojado, usando exclusivamente la partición de staging. Se probó con un alias elegido y también en forma anónima. En la segunda sesión el mensaje apareció durante la visita y sobrevivió a la recarga. Un segundo envío a la pared ocupada devolvió 409. Se comprobó el reporte y se retiraron las publicaciones de ensayo conservando su historial. El teclado se verificó por foco, escritura y viewport móvil reducido. Queda la prueba en un teléfono físico.

[Editor sobre la pared](./pared-828/pared-editor.jpg) · [Mensaje y gorra](./pared-828/pared-y-gorra.jpg) · [Segunda visita](./pared-828/segunda-visita.jpg)

## Antes de invitar a una persona

- En la preview de la rama, abrí la misma dirección en dos perfiles distintos. La ficha debe decir **Prueba**. Usá textos de ensayo exclusivamente allí. En producción, QA y el dueño consultan en modo lectura. Los navegadores con cookie de la Central y el modo `?prueba=1` quedan bloqueados para publicar en el dominio público.
- Probá cerrar antes de publicar, los atajos mientras escribís, el foco al volver, el giro del techo y el teclado táctil. Verificá el mensaje en el otro perfil, al recargar y al volver a entrar. Con dos borradores abiertos, un único envío puede ocupar la pared. Durante una visita visible a Moda, se consulta el estado cada 30 segundos.
- Producción y staging usan capacidades independientes de 32 bytes en `WALL360_CAPABILITY` (secreto del servidor). Staging se configura únicamente para la rama del piloto. En Supabase sólo se guardan sus hashes SHA-256 en `ut360_wall.keys`. La llamada de visitantes usa la clave publicable y la capacidad acotada a su entorno. Los permisos del rol permiten exclusivamente lo que requieren las operaciones del piloto.

## Revisión privada

En [SQL Editor del proyecto operativo](https://supabase.com/dashboard/project/lqsnrqnmmeyzcnurfpos/sql/new), consultá la bandeja. Esta consulta devuelve la pared, el momento y el estado de revisión, sin texto, alias, contactos ni identificadores del navegador.

```sql
select id, wall, created_at, reported_at, withdrawn_at, verdict
from ut360_wall.review where scope = 'live' order by created_at;
```

Una fila nueva es **candidata**. El staging queda excluido. Revisá el mensaje y los reportes. Confirmá sólo una participación voluntaria ajena a Pablo, el equipo y las pruebas. Una visita anónima por sí sola no demuestra quién estaba detrás del navegador. Si el origen es incierto, dejala pendiente. El formulario no pide correo. El marcador de frecuencia es un HMAC diario del servidor y no se comparte.

Con el ID de la fila revisada, elegí la acción correspondiente en SQL Editor. Las operaciones de retiro y revisión quedan reservadas al personal con acceso al proyecto.

```sql
-- Confirmar una participación revisada. Para pruebas internas, usar 'internal'.
update ut360_wall.notes set verdict = 'visitor', reviewed_at = now()
where scope = 'live' and id = '<id revisado>' and withdrawn_at is null and verdict is null;

-- Retirar de la pared una publicación abusiva o con información íntima.
update ut360_wall.notes set withdrawn_at = now()
where scope = 'live' and id = '<id revisado>' and withdrawn_at is null;

-- Sólo la primera señal confirmada. Compartir fecha y pared.
select wall, created_at from ut360_wall.review
where scope = 'live' and verdict = 'visitor' and withdrawn_at is null
order by created_at limit 1;
```

Para retirar una prueba propia de la preview se usa su ID exacto con `scope = 'staging'`. Las retiradas conservan la fila para auditoría y liberan la pared. La aplicación no expone el historial ni permite borrar o editar mensajes ajenos.

## Después de la primera señal

El siguiente gesto propuesto es **ampliar gratis** un texto y conservar ambas autorías. La protección queda en diseño. Una futura prueba con monedas ficticias requiere versiones, sustitución por un número estrictamente superior y ampliación por la mitad de la protección vigente, con redondeo acordado. Moderación conserva la facultad de retirar. Hoy no hay saldo, bloqueo, importe de aporte público ni recompensa.

Para evaluar aportes reales en otra fase, acordar primero las reglas y el consentimiento. Verificar el recibo con el proveedor y registrar en privado proveedor, referencia única, moneda, importe y estado. Procesar cada referencia una sola vez. Pedir un correo únicamente si alguien opta por comprobante o aviso del espacio, sin uso comercial. Cualquier devolución requeriría revisión y aprobación caso por caso. El checkout actual conserva su funcionamiento.
