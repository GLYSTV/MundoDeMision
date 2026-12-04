import fs from 'node:fs';

const manifest = 'android/app/src/main/AndroidManifest.xml';
if (!fs.existsSync(manifest)) {
  console.error('No se encontró el manifiesto Android. Ejecuta npx cap add android primero.');
  process.exit(1);
}
let xml = fs.readFileSync(manifest, 'utf8');
// Forzar horizontal, ideal para el juego y los televisores.
xml = xml.replace(/(<activity\\b[^>]*)(>)/s, (full, before, close) => {
  if (/android:screenOrientation=/.test(before)) {
    return before.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"') + close;
  }
  return before + ' android:screenOrientation="landscape"' + close;
});
fs.writeFileSync(manifest, xml);
console.log('Android configurado en orientación horizontal.');
