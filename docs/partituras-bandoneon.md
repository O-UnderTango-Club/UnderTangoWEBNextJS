# Partituras para bandoneón · piloto Tango Chill con crescendo

- Ruta pública: `/partituras-para-bandoneon`. Está en el sitemap y enlazada desde Producciones musicales en español.
- Precio aprobado: ARS 18.000 por la parte de bandoneón en PDF (3 páginas) y dos MP3 (grabación de referencia y pista completa sin bandoneón).
- Solo se alojan muestras en `public/musica/bandoneon/tango-chill-con-crescendo/`: los primeros 25 segundos del archivo de muestra y la primera página de la partitura. Los archivos completos y sus enlaces deben permanecer fuera del repositorio y del sitio público.

## Habilitar el checkout

1. Verificá que el link de Mercado Pago sea para este pack, cobre ARS 18.000 y muestre la cuenta vendedora correcta. Confirmá antes cómo se entregará el pack tras verificar la acreditación.
2. Configurá `BANDONEON_MERCADO_PAGO_URL` en Vercel para el entorno correspondiente usando ese enlace. Acepta un enlace HTTPS corto `mpago.la` o una ruta HTTPS `/checkout/...` de `mercadopago.com.ar`. El valor es un enlace público de cobro, jamás una clave ni credencial. No lo reemplaces por un enlace de prueba.
3. Desplegá de nuevo: la página se prerenderiza y toma la configuración durante el build. Abrí la página y verificá el destino y el precio sin efectuar ningún pago. Sin enlace válido la página conserva las muestras y no ofrece comprar ni anuncia disponibilidad como oferta.

## Muestra e incentivo

La primera página del PDF es una descarga directa gratuita, sin cuenta ni compra. El pack completo conserva el precio y entrega manual descritos arriba. Tras publicar un video interpretando la obra, quien compró el pack puede solicitar el reintegro del importe pagado enviando el enlace público y número de operación al correo de UnderTango. Verificar compra e interpretación y no duplicar reintegros; no se automatiza ningún pago.

## Comentarios

Los comentarios no solicitan correo ni compra. Se guarda solamente alias, texto público, fecha e identificador de solicitud, un hash diario del visitante para limitar spam (no el IP) y reportes. La sección permite reportar: tres reportes con hashes diarios distintos ocultan un comentario; también puede moderarse con `hidden_at` en el panel SQL de Supabase. No se publica contenido de prueba en producción. La API limita 3 comentarios por tag en 24 h, uno por minuto, rechaza enlaces/datos de contacto, valida consentimiento, usa textos renderizados por React y reintentos idempotentes. Muestra 30 comentarios a la vez sin datos de administración.

La API reutiliza la capacidad de servidor existente del muro 360: el entorno preview sólo escribe en scope staging, y los dominios reales de producción sólo en scope live. No agregar claves al código ni al cliente. La migración `20261223205904_partituras_comments.sql` crea un esquema independiente y revoca todo acceso directo a tablas; el RPC comprueba la capacidad antes de leer/escribir. Para revisar comentarios (sin exponer rate tags), consultar solamente `id,alias,body,created_at,hidden_at` del scope correspondiente. Para ocultar spam, actualizar `hidden_at=now()` del ID verificado. El restablecimiento de un comentario oculto debe acompañarse de revisión de sus reportes. No reutilizar mensajes de staging como mensajes reales.

El preview de una rama sin la capacidad 360 puede usar una capacidad exclusiva de staging (`SCORE_COMMENTS_STAGING_CAPABILITY`), sensible y con caducidad en `ut_partituras.preview_capabilities`. No funciona con scope live; eliminar su digest al concluir pruebas. No se modifica el entorno de producción ni el de otras ramas.
