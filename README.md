# MUNDO DE MISIÓN — APK Android y TV Box

Este repositorio convierte el juego HTML en una aplicación Android usando Capacitor.
El juego se incluye localmente en `www/index.html`; no necesita alojar el HTML en una web para ejecutarse.

## Crear la APK desde GitHub

1. Crea un repositorio nuevo en GitHub, por ejemplo `mundo-de-mision`.
2. Sube **todo el contenido** de esta carpeta a la raíz del repositorio (incluida la carpeta `.github`).
3. En GitHub abre la pestaña **Actions**.
4. Selecciona **Crear APK - Mundo de Misión** y pulsa **Run workflow**, o espera a que compile después de subir a `main`.
5. Cuando termine en verde, abre la ejecución y baja a **Artifacts**.
6. Descarga `MUNDO-DE-MISION-APK`; dentro encontrarás `app-debug.apk`.
7. Copia la APK al teléfono o TV Box e instálala. Puede ser necesario autorizar la instalación desde esa fuente.

## Controles

- En teléfono: controles táctiles grandes; jugar en horizontal.
- En TV Box: usa las flechas del control remoto, Enter/OK, Espacio y teclas compatibles.
- El juego y sus recursos principales van dentro de la APK.

## Importante

- Esta plantilla genera una APK de depuración (`app-debug.apk`) para pruebas e instalación directa.
- Para publicar en Google Play o distribuir actualizaciones firmadas, se debe crear y proteger una clave de firma y generar una versión release.
- El identificador Android inicial es `com.mundodemision.juego`. No lo cambies después de distribuir la primera versión.
