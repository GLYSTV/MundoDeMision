import fs from 'node:fs';
import path from 'node:path';

const manifest = 'android/app/src/main/AndroidManifest.xml';
if (!fs.existsSync(manifest)) {
  console.error('No se encontró el manifiesto Android. Ejecuta npx cap add android primero.');
  process.exit(1);
}
let xml = fs.readFileSync(manifest, 'utf8');
// Forzar horizontal (sensor: permite girar entre los dos lados horizontales).
xml = xml.replace(/(<activity\b[^>]*?)(\s*>)/s, (full, before, close) => {
  if (/android:screenOrientation=/.test(before)) {
    return before.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="sensorLandscape"') + close;
  }
  return before + ' android:screenOrientation="sensorLandscape"' + close;
});
fs.writeFileSync(manifest, xml);

// Pantalla completa inmersiva (sin barra de estado ni de navegación) y bajo la muesca.
const javaRoot = 'android/app/src/main/java';
const found = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : f === 'MainActivity.java' && found.push(p); } })(javaRoot);
if (found.length) {
  const pkg = /package\s+([\w.]+);/.exec(fs.readFileSync(found[0], 'utf8'))[1];
  fs.writeFileSync(found[0], `package ${pkg};

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        immersive();
    }
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }
}
`);
  console.log('Pantalla completa inmersiva configurada.');
}
console.log('Android configurado en orientación horizontal.');
