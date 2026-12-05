# Mundo de Misión — edición WebGL 3D mejorada

Esta edición incorpora un renderizador WebGL 3D procedural de mayor detalle, sin dependencias externas. El motor original del juego continúa siendo responsable de la física, colisiones, controles, misiones, enemigos, monedas, poderes y progreso guardado.

## Cambios visuales
- Modelos 3D procedurales más suaves y detallados para el protagonista, enemigos, objetos y decoración.
- Protagonista con sudadera roja, mochila, extremidades articuladas, rostro y animación de carrera.
- Iluminación difusa, brillo especular moderado y niebla atmosférica.
- Cámara en perspectiva, montañas, nubes, sol y planos de profundidad.
- Árboles, rocas, flores, plataformas, monedas y efectos ambientales con volumen.
- Mejor adaptación de los tipos reales de decoración del motor original.

## Compatibilidad y límites
- No modifica las 20 misiones ni la lógica de juego original.
- No requiere conexión para descargar bibliotecas durante la ejecución.
- Si WebGL no está disponible o se pierde el contexto gráfico, se muestra el Canvas 2D original.
- Los modelos son geometría procedural low-poly suavizada; no son todavía modelos artísticos externos de alta fidelidad ni una producción equivalente a un juego AAA.

## Compilar APK
En GitHub Actions ejecuta el flujo `Crear APK - Mundo de Misión` con `workflow_dispatch`, o sube los cambios a la rama `main`.


## Actualización 3D Comercial (procedural)

Esta edición mejora el renderizador WebGL con sombreado procedural de superficie, variación de materiales, luz especular y de borde, vegetación con movimiento sutil, detalles adicionales del protagonista y partículas ambientales animadas. Se mantienen el motor de juego 2D, sus misiones, colisiones, controles y guardado. Los modelos siguen siendo geometría procedural de bajo/medio poligonaje; no se incluyen modelos externos de alta resolución ni se afirma una conversión completa a un motor 3D comercial.


## Corrección visual
Esta versión desactiva el renderizador WebGL provisional que reemplazaba el arte del juego y vuelve a mostrar el renderizador original de las misiones. También incorpora un rediseño de interfaz con paleta de aventura, HUD, botones táctiles y pantallas más consistentes. No se modificaron el motor de juego, las 20 misiones, controles, físicas, colisiones ni guardado. Esta corrección prioriza una presentación coherente frente al 3D geométrico anterior; no debe confundirse con una conversión a modelos 3D profesionales.
