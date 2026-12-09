# Anchor — Simulador Marítimo Offline (Android APK)

Aplicación híbrida moderna construida con **React + TypeScript + Vite + Tailwind CSS + Capacitor 6 + Dexie (IndexedDB)**, diseñada para funcionar **100% sin Internet** y permitir la **carga de nuevos documentos y preguntas directamente dentro del APK** sin tener que recompilarlo.

## Funciones incluidas
- **487 preguntas únicas depuradas** (ES: 210, FFS: 159, LSA: 109, OMI: 9) con **53 imágenes/símbolos OMI deduplicados**.
- **Modo Práctica:** por categoría completa, bloques de 30 preguntas o banco de errores, con corrección inmediata y explicaciones técnicas.
- **Modo Examen (Simulacro):** simulacro oficial (75 preguntas / 60 min) y modo personalizable con cronómetro, marcado de dudas y revisión completa al finalizar.
- **Registro automático de preguntas incorrectas:** se limpian solo tras responderlas bien 2 veces seguidas.
- **Estadísticas e historial local:** precisión global, progreso por categoría e historial de intentos.
- **Interfaz bilingüe (ES / EN) + traductor individual por pregunta (`EN ↔ ES`)** en cada tarjeta.
- **Editor integrado y Gestor de Carga Offline:** importa `.json`, `.zip` (con imágenes), `.csv` (Excel), `.pdf` o `.txt` desde el teléfono con detección automática de duplicados y exportación de respaldo.

## Cómo compilar el APK de Android

### Requisitos previos
- Node.js 18+
- Android Studio (con Android SDK instalado) y JDK 17

### Pasos
```bash
# 1. Instalar dependencias
npm install

# 2. Compilar la aplicación web
npm run build

# 3. Crear la plataforma Android (solo la primera vez)
npx cap add android

# 4. Sincronizar archivos y plugins con Android
npx cap sync android

# 5. Abrir en Android Studio para generar el APK firmado
npx cap open android
```

En Android Studio:
- Para pruebas rápidas: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
- Para versión final firmada: **Build → Generate Signed Bundle / APK → APK**.
