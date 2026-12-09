import fs from 'node:fs';
import path from 'node:path';

const srcRes = path.resolve('android-icons', 'res');
const dstRes = path.resolve('android', 'app', 'src', 'main', 'res');

if (!fs.existsSync(dstRes)) {
  console.error('[apply-icons] No existe la carpeta android. Ejecuta primero: npx cap add android');
  process.exit(1);
}

// Eliminar vectores por defecto de Capacitor que pueden interferir con los iconos PNG
const legacyFiles = [
  path.join(dstRes, 'drawable', 'ic_launcher_background.xml'),
  path.join(dstRes, 'drawable-v24', 'ic_launcher_foreground.xml')
];
for (const file of legacyFiles) {
  if (fs.existsSync(file)) {
    fs.unlinkSync(file);
  }
}

// Copiar recursivamente todos los mipmap-* y XML adaptativos
function copyRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

copyRecursive(srcRes, dstRes);
console.log('[apply-icons] Iconos de Anchor aplicados correctamente en android/app/src/main/res');
