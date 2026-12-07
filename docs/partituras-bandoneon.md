# Partituras para bandoneón · piloto Tango Chill con crescendo

- Ruta pública: `/partituras-para-bandoneon`. Está en el sitemap y enlazada desde Producciones musicales en español.
- Precio aprobado: ARS 18.000 por la parte de bandoneón en PDF (3 páginas) y dos MP3 (grabación de referencia y pista completa sin bandoneón).
- Solo se alojan muestras en `public/musica/bandoneon/tango-chill-con-crescendo/`: los primeros 25 segundos del archivo de muestra y la primera página de la partitura. Los archivos completos y sus enlaces deben permanecer fuera del repositorio y del sitio público.

## Habilitar el checkout

1. Verificá que el link de Mercado Pago sea para este pack, cobre ARS 18.000 y muestre la cuenta vendedora correcta. Confirmá antes cómo se entregará el pack tras verificar la acreditación.
2. Configurá `BANDONEON_MERCADO_PAGO_URL` en Vercel para el entorno correspondiente usando ese enlace. Acepta un enlace HTTPS corto `mpago.la` o una ruta HTTPS `/checkout/...` de `mercadopago.com.ar`. El valor es un enlace público de cobro, jamás una clave ni credencial. No lo reemplaces por un enlace de prueba.
3. Desplegá de nuevo: la página se prerenderiza y toma la configuración durante el build. Abrí la página y verificá el destino y el precio sin efectuar ningún pago. Sin enlace válido la página conserva las muestras y no ofrece comprar ni anuncia disponibilidad como oferta.
