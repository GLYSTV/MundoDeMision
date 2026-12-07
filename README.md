# Mundo de Misión

Juego de aventuras para Android y navegador, con 20 misiones y combate arcade lateral.

## Combate arcade estilo KOF

- La pelea final contra el Rey Sombra usa `www/fight.js`.
- Combate al mejor de tres rounds: gana quien obtiene dos rounds.
- Movimiento lateral, salto, puño, patada, bloqueo y poderes especiales.
- Combos, uppercut, golpes fuertes, barra de energía y ataque súper.
- El rival tiene comportamiento automático de combate: se acerca, ataca, bloquea y reacciona a los golpes.
- Controles táctiles en pantalla y teclado en navegador.
- La pelea se inicia desde el encuentro con el jefe final en el mundo de la misión.

**Nota:** esta versión conserva la aventura y el sistema de misiones existente. No se ha convertido todavía cada misión en una pelea KOF independiente; el combate arcade está integrado en el enfrentamiento final existente.

## Archivos principales

- `www/index.html`: juego principal.
- `www/fight.js`: motor de combate lateral.
- `www/renderer3d.js`: renderizador alternativo conservado en el repositorio.
- `capacitor.config.json`: configuración de la aplicación Android.
- `.github/workflows/publish-game.yml`: publicación automática de `www/` en GitHub Pages.
- `.github/workflows/build-apk.yml`: compilación del APK.

## Subir a GitHub

1. Descomprime este ZIP.
2. En tu repositorio, sube el **contenido** de `MundoDeMision-main` a la raíz de la rama `main` (no subas una carpeta adicional dentro del repositorio).
3. Activa GitHub Pages con la opción **GitHub Actions** en Settings > Pages.
4. En Actions ejecuta `Publicar juego web automáticamente` si no inicia por sí solo.
5. El APK se compila con el workflow `Crear APK - Mundo de Mision`.

## Firma APK

El workflow acepta los secretos `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` y `KEY_PASSWORD`. Si no están configurados, el workflow usa la configuración de firma de depuración prevista por el proyecto.

## Verificación local

Los scripts JavaScript del juego deben pasar `node --check`. El juego web requiere conexión a Internet si se usa la URL remota configurada en `capacitor.config.json`.
