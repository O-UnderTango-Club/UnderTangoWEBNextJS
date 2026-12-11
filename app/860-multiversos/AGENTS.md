# Órganon de 860 Multiversos

## Archivo vigente

El mapa del operador se llama **Controles-860.json**. La partitura conserva una copia privada en el navegador del instrumento y el proyecto **Multiversos** enlaza su copia de trabajo en **Documento de apoyo** del panel UnderTango. Usá siempre el mismo archivo de Drive y su historial de versiones.

El [Órganon de la partitura](https://www.undertangoclub.com/860-multiversos/organon) muestra la fecha de revisión, el banco S1–S9 por función, el máster, las asignaciones históricas de síntesis, los transportes, las distribuciones MIDI, las teclas de computadora y los controles de la Hercules. El archivo guarda también los identificadores y alias necesarios para recuperar las asignaciones. Los niveles instantáneos de mezcla y las grabaciones pertenecen a la interpretación.

## Cada vez que se trabaje con 860

1. Abrí el Órganon en el perfil que Pablo usa para tocar y consultá la copia del proyecto. Compará las funciones, el dispositivo, el canal y el número de CC o nota. La fecha de la primera lectura de un perfil identifica la captura, no la fecha en que se movió un fader. Un perfil recién abierto puede carecer de asignaciones.
2. Tomá como referencia los últimos cambios de Pablo en ese instrumento. Si hay mapas distintos, cotejá el historial y las funciones que cambiaron antes de restaurar. Conservá las asignaciones existentes al editar la partitura, generar un ensayo local o publicar.
3. Al reasignar o quitar una tecla, un botón o un fader, comprobá el registro con su fecha, el valor anterior y el nuevo. Para los loops, revisá **Volumen**, **Play / stop** y las demás funciones de cada sample. Revisá también los cruces con el máster y síntesis. Dejá cualquier cruce a decisión del operador.
4. Al cerrar una sesión con cambios, descargá **Controles-860.json** del instrumento y reemplazá el contenido del archivo de Drive enlazado al proyecto, conservando su ID. Volvé a leer el archivo, comprobá la última asignación y registrá la verificación en el seguimiento de Multiversos. En sesiones sin cambios alcanza con cotejar la revisión.
5. Para recuperar el mapa en otro navegador o en una copia local, importá la copia vigente, revisá las diferencias y aplicala. Comprobá un fader de loop y un botón de transporte. Si cambió el orden de conexión USB, verificá que responda el dispositivo por su nombre y que el equipo que ocupa el puerto anterior conserve sus propias funciones. Las pruebas físicas se hacen en el ensayo. En pruebas de software usá un perfil descartable y dejá libre la sesión de Pablo.

En la lupera A9, el fader de volumen de un casillero vacío y disponible lo elige para la próxima grabación. En un casillero ocupado se puede mezclar, mutear o reproducir conservando el destino elegido. El nombre S1–S9 o el botón MIDI **Elegir destino** permite saltar a cualquier casillero disponible para grabar. La grabación manual empieza en S1 por defecto. Cada toma deja elegido el siguiente número, incluso si está ocupado, y después de S9 vuelve a S1. Verificá la vuelta de S9 a S1 con el banco lleno y el salto de S8 a S9 tras una selección manual.

Cada casillero guarda en el navegador su último volumen ajustado por MIDI o en pantalla. Si queda vacío, muestra el porcentaje guardado para la próxima toma. Probá recargar y volver a grabar con un valor intermedio y con el volumen en cero.

La lupera abre con **G·DJ** apagado. La consola DJ sigue sonando en sala y su señal entra en la toma cuando se activa **G·DJ**, al lado de **Tocar · P**. Elegí la fuente antes de grabar. Probá una toma con los decks sonando, activá **G·DJ** y repetí la toma.

El piano de Pablo tiene 66 teclas y comienza en MIDI 36. En las escenas con cubos cada semitono físico, incluidas las teclas negras, avanza una celda. Las caras tienen nueve teclas consecutivas y cada cubo ocupa 27. El selector de cubo corresponde a las teclas de computadora. En el tramo de 111 Hz la tecla física número n toca n × 111 Hz cuando la escena ofrece esa celda. En afinación temperada se mantiene la posición de las celdas. El Órganon guarda la primera tecla para otros teclados.

La escena 16 visible introduce el teclado temperado sobre el fractal. Durante la escena se atenúan las capas de la lupera hasta vaciar S1–S9 y recuperar el nivel de mezcla. Desde la 17 visible los cubos muestran la afinación temperada. La escena 19 visible propone un acompañamiento rítmico suave para improvisar. La escena duplicada se retiró del recorrido. Los identificadores de las otras escenas se conservan para sus automatizaciones. Antes de Bach se alternan capas de instrumento y percusión, disparadas por el intérprete. Cada escena de percusión usa un único timbre con altura variable. En el tramo visible 17–30, **Grabar capa** inicia o termina la toma del instrumento aislado. El paso de escena también cierra esa toma. La duración de la escena puede editarse. El bloque electrónico posterior, identificado por las escenas 32–39 del archivo, conserva las tomas automáticas en S1–S8. El botón **▶ Todos** de la lupera tiene su propia asignación MIDI. Reanuda juntos los loops del banco en el pulso vigente y conserva sus volúmenes y silencios. El **Play general** sigue controlando la partitura.

Las luces, las ondas de la lupera y su reproducción comparten el origen del compás. **En vivo** registra el audio en el lugar del ciclo donde se tocó. Un sonido que entra en el segundo compás se dibuja y vuelve a sonar en ese compás. Probá también una toma que cruza del último compás al primero.

El teclado, MIDI y el botón de sonido tocan el instrumento de la escena indicada. Al pausar se puede tocar ese mismo instrumento mientras el reloj y las grabaciones esperan. El sintetizador de cierre entra en Fin y sigue tocable tras terminar la partitura. Stop apaga el audio y vuelve al inicio. Play empieza de nuevo.

**Stop general** tiene su propio botón MIDI junto al stop de la partitura. La primera pulsación pausa la escena en el punto actual. La segunda vuelve al inicio de la obra. Play entre ambas pulsaciones reanuda la escena y reinicia la secuencia de Stop. **Vaciar lupera** requiere dos pulsaciones del mismo botón dentro de tres segundos. Una pulsación muestra la confirmación. La segunda detiene el banco, cancela sus tomas en curso y libera S1 a S9, incluido el historial de deshacer de esas tomas. Verificá el stop y el vaciado con audio de prueba en un perfil descartable.

**Play general** inicia, pausa y reanuda la partitura desde el mismo punto, tanto en pantalla como con su control MIDI. **Pausa general** conserva su asignación junto a Pausar y siempre lleva a pausa. Al aprender un control, la nueva función reemplaza la que tenía ese mismo dispositivo, canal y señal. Verificá el cambio en el Órganon y comprobá ambos destinos.

El archivo se actualiza cuando cambian las asignaciones. Su historial conserva hasta 64 revisiones recientes por perfil. Los cambios de teclas incorporadas se registran al abrir la nueva versión de la partitura. Al modificar esos controles, actualizá la referencia en `control-map.ts` en el mismo cambio y verificá exportación, reapertura y recuperación.

## Ciclos de percusión en vivo

En las escenas visibles 63, 65, 66 y 71, **Secuencia al BPM de escena** repite el patrón de cuatro pulsos mientras haya una tecla sostenida. Al soltar la última, la aguja se detiene y los golpes que ya sonaron conservan su caída natural. Si Matriz está esperando su entrada, arranca en el mismo tiempo 1 y repite el patrón durante los compases de la toma. El modo **Un golpe por tecla** sigue disponible para tocar libremente. La proyección marca los puntos con el reloj de audio y muestra el BPM de grabación en el costado.

**BPM de escena** se guarda por escena y controla el instrumento, la cuadrícula y la duración de las tomas. **BPM de samples** controla la velocidad del banco S1–S9 y entra en el siguiente tiempo 1 si hay samples reproduciéndose. **BPM de la consola DJ** fija el tempo de ambos decks según el BPM original de cada pista. **BPM general** lleva esos tres ajustes al mismo valor en la escena seleccionada. Cada control admite su propia asignación MIDI. Durante una toma, el BPM de escena queda fijo. Probá una vuelta grabada, la separación de los tres ajustes, el cambio general y la recuperación del mapa MIDI.

**Volumen del bombo** está debajo del transporte. Controla el golpe seco de la escena visible 56. El pulso sigue **BPM general** fuera de la entrada. El tempo y el punto de entrada del primer pad definen las tres escenas previas a ese tema. La pista marca una negra por vez y pasa al máster por una sola vía seca. Probá un cambio de BPM, una transición, el fader en cero y Stop.

En **Foco** (57), el bombo se escucha seco, con un ataque por negra. Al probar o retomar Foco, los pads asignados a esa escena quedan disponibles manualmente y el cue siguiente conserva su arranque. Probá la recuperación con un pad asignado a Foco y otro a la 59.

## Consola DJ

Los pads 1 y 2 pertenecen al deck A y los pads 3 y 4 al B. En **Temas guardados**, **Cargar en pad** asigna el tema elegido a uno de los cuatro pads. Con una escena en marcha, un toque lo reproduce y el siguiente lo pausa en su posición. Si su deck contiene otro tema, el pad lo reemplaza y el otro canal sigue sonando. El botón físico de carga prepara el otro pad de ese deck mientras está en pausa. El selector **Esc.** junto a cada botón MIDI dispara el tema de ese pad al entrar en la escena elegida. **0** deja el pad en modo manual. Los temas musicales automáticos pasan por estos selectores. Los botones **MIDI** aprenden los pads, el crossfader y los faders de volumen A y B. Al cambiar de puerto se usa el nombre del dispositivo cuando es único. Verificá en el Órganon que los siete controles y las asignaciones previas aparezcan en la exportación.

«Preludio Futurista» conserva su pad y su asignación MIDI. Abre automáticamente en Esfera 3D (42 visible), a velocidad original y desde el principio. La esfera lleva los contornos de uno a once de la polirritmia a planos que giran sobre el mismo borde. La arista entre 1 y 2 forma parte del eje. En la 42 la esfera se proyecta en silencio y el Preludio entra con un fundido de la lupera de hasta cinco segundos. Al llegar a cero se vacía el banco. La pausa conserva la posición del fundido. En Esfera en contacto (43 visible), las figuras siguen girando sobre su eje y apoyan cada lado tangente a la esfera contraída. Dura al menos 10 segundos y sus últimos 5 funden la proyección y la percusión de las figuras. Eco de letras entra en la 44 con un fundido visual de 5 segundos. El videoclip empieza desde su primer cuadro con el tema ya en marcha. La pista dura 5:17,48: sigue por las escenas siguientes hasta su final, antes de la entrada de preparación del Hardstyle. El videoclip conserva su ciclo de 30 segundos. En el rótulo de la fecha se lee «12/12». Otra pulsación pausa y la siguiente retoma. El videoclip sigue el reloj del tema y se proyecta al 80 % de opacidad. El audio sale de la consola DJ.

## Cámara y audiovisuales

La cámara empieza apagada al abrir 860 y se activa al entrar en la escena visible 60. **Mostrar cámara** controla la señal durante toda la función. Probá que siga al avanzar de escena y que apagarla libere la webcam.

En **Ajustes de cámara** podés elegir **Color**, **ASCII (caracteres)** o **Código H**. En **Automático**, la cámara pasa de barrido a trenza entre las escenas visibles 60 y 66. El teclado deforma los caracteres y la música mueve las distintas bandas de imagen. **Interacción con la proyección** ajusta cuánto se combinan la imagen de la cámara, las capas de video y las ondas del sonido. Probá cambiar de modo con la cámara en uso y ajustar la interacción a 0% y 100%.

**Activar audiovisuales** muestra clips mudos como capas sobre la proyección. Cada clip guarda su escena visible de inicio y su opacidad. La pieza de Ø Tango Rave entra después de la escena 60 y reacciona al sonido de la sala. Las escenas visibles 78, 79, 80 y 82 dejan la proyección a su animación. La mezcla y las notas MIDI producen gestos distintos. Las grabaciones musicales siguen entrando por los pads de la consola DJ.

**Mostrar notas del piano** se enciende a partir de **El último café**, escena visible 87. Tocá un acorde con un bajo separado y comprobá que las notas aparezcan en cifrado americano, con el bajo al pie. Probá que se retiren al soltar las teclas o al levantar el pedal de sustain. **Activar pizarra** permite dibujar con el mouse sobre la proyección. **Borrar pizarra** limpia el dibujo.

**Trama de los interludios** está junto a **Mostrar cronómetro**. Abarca los interludios hasta **Ascenso** (ID 59). La escena 42 visible mantiene la esfera como proyección al activar la trama. En **Interferencia** (53), tocá un acorde de abajo hacia arriba. El bajo mueve el punto blanco sobre la onda menta, la segunda altura mueve el azul, la tercera el ámbar y la cuarta agrega una trama plateada que se desvanece al soltarla. El teclado MIDI ordena las alturas reales antes de la transposición del parche. También admite un arpegio corto de notas distintas. En la partitura, **Mostrar cuatro voces** muestra las alturas activas y funciona junto con **Mostrar notas del piano**. Al soltar, cada punto retrocede suavemente hasta detenerse. Los botones La2, La3, Mi4 y La4 del piloto táctil conservan sus colores cuando se prueban por separado. **Refuerzo de 333 Hz** comienza apagado. Al habilitarlo, el ataque de la tercera voz dispara también el seno de prueba por el fader del sintetizador, con ataque de 80 ms y caída a silencio a los 720 ms. Probá un regreso a Espejo, un salto a Ascenso y la salida a Primera voluntad. El interruptor de trama permite comparar la proyección anterior durante la ejecución.

## Luces de sala

Creá un enlace por ensayo en **Luces · Control de sala**. Abrí ese enlace en la notebook de QLC+ y conectá el panel al acceso web local de QLC+. Activá el automático desde la cabina y luego habilitá el envío desde 860. Las escenas con una función "860 E" y su número visible de tres cifras llevan la luz a ese estado. Probá el avance, un salto directo, el paso a manual y la recuperación tras un corte con dos conexiones distintas.

El proyecto de ensayo trae dos intensidades para el dimmer virtual de las escenas visibles 60 y 61. Tras recibir el montaje de la sala, programá en una copia de su .qxw los valores y fundidos para el patch real. La prueba final incluye comprobar los estados sobre las luminarias y operar a mano desde QLC+.

## Votación de la sala

«La sala respira» se anticipa visualmente durante «El último café» (88 visible). El QR entra con la coda y abre una página por función. Al entrar a las escenas de votación visibles 91, 95 y 99, esa misma página presenta una pregunta de pulso, timbre o color. El resultado de cada ronda se suma a los anteriores y se aplica al instrumento, al fraseo y a la proyección de la coda. Después de la tercera ronda la página muestra el cierre. Probá las tres rondas en una sola pestaña del público, el voto único por ronda y el avance manual de la partitura.

## Videos del piloto local

Cuando Pablo pida revisar material nuevo en `G:\00 - Inicio\860`, ejecutá `node scripts/piloto-860/revisar-clips.cjs` desde la raíz del piloto. Compara el contenido de los originales por SHA-256, incluso si se renombraron. Revisá la imagen y la pista de audio de cada incorporación y elegí la escena por su relación con lo que se proyecta y se toca.

Las asignaciones están en `scene-videos.json`. Cada uso indica escena, encuadre, opacidad y si el clip se repite. Guardá la copia de reproducción en `public/multiversos`, reconstruí el HTML del piloto y probá el fondo con la animación, la pausa, el máster y el cambio de escena. Luego ejecutá `node scripts/piloto-860/revisar-clips.cjs "G:\00 - Inicio\860" --escribir` para actualizar `Registro de clips de 860.txt` junto a los originales.

## Material de montaje

La guía pública está en `public/860-multiversos/materiales.html`. `npm run materiales:860` genera el ZIP desde la partitura y sus referencias audiovisuales. El armado público se ejecuta con `--publico` en cada build. Para comprobar una entrega, extraé el ZIP en otro perfil y tocá la escena 1 sin conexión. Las asignaciones personales se transportan con la exportación privada del Órganon.
