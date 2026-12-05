import fs from 'node:fs';

const file = 'android/app/build.gradle';
if (!fs.existsSync(file)) { console.error('No se encontró ' + file); process.exit(1); }
let g = fs.readFileSync(file, 'utf8');

// Número de versión que sube en cada compilación (Android exige que aumente para actualizar).
const vc = process.env.VERSION_CODE || '1';
g = g.replace(/versionCode\s+\d+/, 'versionCode ' + vc);
g = g.replace(/versionName\s+"[^"]*"/, 'versionName "1.' + vc + '"');

if (process.env.KEYSTORE_PASSWORD) {
  const signing = `
    signingConfigs {
        mdm {
            storeFile file("mdm.keystore")
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        debug { signingConfig signingConfigs.mdm }`;
  g = g.replace(/\n\s*buildTypes\s*\{/, signing);
  g = g.replace(/(release\s*\{)/, '$1\n            signingConfig signingConfigs.mdm');
  console.log('APK firmado con la llave fija (versionCode ' + vc + ').');
} else {
  console.log('AVISO: no hay llave configurada; el APK se firma con llave temporal y NO podrá actualizar la versión anterior.');
}
fs.writeFileSync(file, g);
