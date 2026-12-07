# Mundo de Misión

Juego de aventuras con 20 misiones (Canvas 2D). Estilo visual renovado: portada con el arte oficial, HUD y botones con relieve, colores vivos.

## Cambios de esta versión
- El juego utiliza únicamente el motor Canvas 2D. El renderizador WebGL 3D fue retirado de la carga y de la llamada de renderizado.
- Portada con `title-art.webp` (el arte profesional del icono).
- HUD, botones táctiles, barra de progreso y títulos con estilo caricatura.
- Viñeta oscura reducida para colores más brillantes.

## Compilar APK
GitHub Actions: flujo `Crear APK - Mundo de Mision` (workflow_dispatch o push a main). El APK carga los archivos locales incluidos en `www/`; no depende de una URL remota de GitHub Pages.
