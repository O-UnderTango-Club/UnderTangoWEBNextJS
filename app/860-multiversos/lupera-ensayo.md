# Ensayo de la lupera de 860

## Mapa del bloque electrónico

La base de este ensayo es la revisión a06d02a del 30 de noviembre. La escena retirada de la partitura deja un desplazamiento de un número entre estos identificadores y los números visibles.

| Escena visible | ID | Casillero | Toma en la base | Toma de ensayo |
| --- | --- | --- | --- | --- |
| 31 | 32 | S1 | Bajo de pulso | Bombo |
| 32 | 33 | S2 | Pads abiertos | Bajo |
| 33 | 34 | S3 | Batería electrónica | Hi-hat |
| 34 | 35 | S4 | Arpegio | Acordes |
| 35 | 36 | S5 | Acordes cortos | Melodía |
| 36 | 37 | S6 | Bajo ácido | Sonido estrambólico |
| 37 | 38 | S7 | Melodía de sierra | Contravoz / contramelodía |
| 38 | 39 | S8 | Ensamble por registros | Efectos sonoros puntuales |
| 38 | 39 | S9 | Libre en el bloque automático | Aire / textura |

La escena visible 38 hace dos tomas consecutivas de cuatro compases con sus respectivas entradas. Deja sonar una vuelta de Aire siguiendo el BPM de samples. QLC+ recibe el estado de esa escena al entrar y recibe el de **Pulso residual** al salir, con los números de la partitura. El interludio y el tramo final conservan sus lugares.

## Nivel

La toma aislada viene del instrumento y pasa por el protector de grabación. La toma estéreo pasa por el máster de grabación. La salida silenciosa del procesador que entrega las muestras al navegador tiene una ganancia de 0,75 fuera de la toma. Al reproducir, los faders individuales pesan la mezcla con la raíz cuadrada de la suma de sus cuadrados. Con nueve faders al 100 %, cada capa recibe un factor de 1/3, equivalente a −9,54 dB antes del máster.

El fader individual actúa sobre la ganancia de cada sample. En la prueba MIDI de un sample solo, 100 %, 50 % y 0 % aplicaron ganancias de 1, 0,5 y 0. **Volumen de la lupera** controla los nueve samples después de esa mezcla, con un protector propio antes del máster. Arranca en 67 %, equivalente a aproximadamente +6 dB en el tramo lineal. Se ajusta en pantalla y mediante MIDI CC o Pitch Bend.

## Mediciones de software

Se grabó una nota de prueba del instrumento base en un AudioWorklet a 48 kHz. Se reutilizó la misma toma para el solo, la suma de nueve copias y los recorridos de primera vuelta y de búfer. Las mediciones se hicieron en el motor de audio del navegador con un perfil de prueba.

| Comprobación | Medición |
| --- | --- |
| Toma en la entrada y en el búfer | −28,32 dBFS RMS en ambos puntos |
| Misma toma en solo y con nueve faders al 100 % en la mezcla base | −28,32 y −37,86 dBFS RMS por capa |
| Volumen de la lupera de 25 % a 75 % durante la primera repetición | +9,54 dB en la salida |
| Mismo cambio en la reproducción desde el búfer | +9,54 dB en la salida |
| Cambio en la entrada, la toma estéreo y la toma con G·DJ al mover el fader | 0,00 dB |
| Cambio en teclado, sintetizador y DJ, medidos por sus recorridos | 0,00 dB |
| Pico con nueve copias al máximo más teclado, sintetizador y DJ | −8,43 dBFS |
| Pico con nueve copias coincidentes de nivel elevado | −8,42 dBFS |

Se ejercitó el despacho habitual de MIDI con mensajes simulados. Las nueve tomas recorrieron los IDs internos 32–39 y la proyección dibujó nueve colores a la vez. La fase visual de Aire siguió su voz al cambiar el tempo, volvieron el sonido y el halo después de detener y reanudar, y ambos cedieron al silenciar S9. La API de luces pasó sus pruebas con un QLC+ simulado.

## Ensayo en sala

Probá la vista de ensayo con el teclado y el fader físico. Entrá a la escena visible 38, activá **Mantener escena 38** y grabá los efectos en S8 y después una nota sostenida en Aire. Dejá que suene sin tocar y probá el tempo, el silencio, la detención y la reanudación. Soltá **Mantener escena 38** para continuar. Revisá el equilibrio con las nueve capas en la PA y que el salto de 38 a 39 llegue a QLC+.
