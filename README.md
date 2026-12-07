# Mundo de Misión

Juego de aventuras con 20 misiones (Canvas 2D). Estilo visual renovado: portada con el arte oficial, HUD y botones con relieve, colores vivos.

## Cambios de esta versión
- Se eliminó el renderizador WebGL 3D (se veía bloque/feo); vuelve el motor 2D original, mucho más detallado.
- Portada con `title-art.webp` (el arte profesional del icono).
- HUD, botones táctiles, barra de progreso y títulos con estilo caricatura.
- Viñeta oscura reducida para colores más brillantes.

## Compilar APK
GitHub Actions: flujo `Crear APK - Mundo de Misión` (workflow_dispatch o push a main).

## Pelea final estilo King of Fighters (nuevo)
- `www/fight.js`: al vencer a la guardia y acercarte al Rey Sombra empieza una pelea arcade a 3 rounds (gana quien gane 2).
- Controles: ← → mover, ↑ saltar, J/Z puño (3 seguidos = combo), K/X patada, ↑+puño = uppercut, L/C poder (bola de energía, 20 de barra), Abajo/Shift bloquear. Barra llena = SÚPER.
- En celular aparecen botones táctiles. Si pierdes, pierdes una vida como siempre.
- Gráficos: bloom, etalonaje de color, viñeta y grano aplicados también al mundo 2D.
