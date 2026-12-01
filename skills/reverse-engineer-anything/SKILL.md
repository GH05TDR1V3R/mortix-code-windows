---
name: reverse-engineer-anything
description: Ingeniería inversa avanzada con el motor REA (Reverse Engineer Anything - morluto/rea). Análisis estático y dinámico de ejecutables PE/ELF/Mach-O, deconstrucción de Electron/ASAR, APKs, decompilación y triage de bajo nivel.
category: reversing
---

# REA — Reverse Engineer Anything (morluto/rea)

Cuando esta habilidad esté activa o el usuario solicite analizar un binario, ejecutable, librería, APK o bundle de aplicación empaquetada, debes aplicar la metodología rigurosa del motor **REA** ([github.com/morluto/rea](https://github.com/morluto/rea.git)).

---

## 🏛️ Regla Fundamental: Evidencia sobre Suposición
En toda investigación de ingeniería inversa debes distinguir estrictamente entre:
1. **Observación**: Hechos comprobables leídos directamente del binario o de la salida de REA (direcciones de memoria, hashes SHA-256, cadenas extraídas, imports IAT, secciones PE/ELF).
2. **Derivación**: Cálculos y transformaciones deterministas (entropía de Shannon, cálculo de offsets relativos, desensamblado).
3. **Inferencia**: Hipótesis fundamentadas sobre la intención del programador o comportamiento del software. **Deben etiquetarse siempre explícitamente como hipótesis**.
4. **Desconocidos Explícitos**: Aspectos que no se pueden asegurar sin ejecutar el binario en un entorno sandbox controlado o sin mayor cobertura de descompilación.

---

## 🛠️ Herramientas Nativas de REA Disponibles en Mortix
No intentes adivinar los bytes; utiliza directamente las herramientas del motor REA:

- **`rea_analyze`**:
  * Obtiene una visión general técnica completa de un ejecutable o biblioteca (`.exe`, `.dll`, `.elf`, `.so`, `.dylib`, `.apk`).
  * Identifica formato, arquitectura (x86, x64, ARM, ARM64), protecciones (ASLR, DEP/NX, Stack Canaries), secciones, tabla de símbolos y dependencias.

- **`rea_decompile`**:
  * Descompila el binario completo o un procedimiento específico indicado con el parámetro `procedure` (ej: `main`, `DllMain`, `sub_140001000` o dirección `0x140001000`).
  * Genera pseudocódigo C estructurado y legible.

- **`rea_inspect_js`**:
  * Inspecciona y reconstruye aplicaciones empaquetadas con Electron (`app.asar`), Node.js empaquetado o bundles web minificados.
  * Mapea puntos de entrada (entry points), módulos internos y flujos IPC (`ipcRenderer` / `ipcMain`).

- **`rea_search`**:
  * Busca cadenas de texto, nombres de procedimientos, símbolos de depuración o referencias cruzadas dentro del artefacto analizado.

- **`rea_cli`**:
  * Pasarela para ejecutar cualquier subcomando avanzado del CLI oficial de REA (ej: `rea_cli({ command: "capabilities" })`, `rea_cli({ command: "inspect-pe-resources <path>" })`, `rea_cli({ command: "extract-artifact <path>" })`).

---

## 🎯 Guía de Enrutamiento por Objetivo

1. **Binario Nativo Windows (`.exe`, `.dll`) o Linux (`ELF`, `.so`)**:
   * Ejecuta primero `rea_analyze({ path: "archivo.exe" })` para obtener el triage de arquitectura, cabeceras y secciones.
   * Si buscas funcionalidad específica (ej: login, cifrado, comunicación C2), usa `rea_search({ path: "archivo.exe", query: "password" })`.
   * Para analizar la lógica interna, usa `rea_decompile({ path: "archivo.exe", procedure: "nombre_o_direccion" })`.

2. **Aplicación Electron o Archivo ASAR (`app.asar`, `resources/app`)**:
   * Ejecuta `rea_inspect_js({ path: "app.asar" })`.
   * Revisa la configuración de fusibles (`fuses`) y llamadas a `nodeIntegration` o `contextIsolation`.

3. **Paquete Android (`.apk`) o Archivo Comprimido**:
   * Usa `rea_analyze({ path: "app.apk" })` para inventariar clases, librerías nativas `.so` y recursos.
   * Si necesitas extraer los artefactos, usa `rea_cli({ command: "extract-artifact app.apk" })`.

---

## 📋 Estructura Obligatoria del Informe de Reversing
Al finalizar un análisis con REA, presenta los hallazgos en este formato:
- **Resumen Ejecutivo**: Qué es el artefacto, arquitectura y propósito aparente.
- **Evidencia Observada**: Hashes, secciones anómalas, IAT (funciones importadas críticas como inyección, red o persistencia).
- **Flujo de Ejecución y Descompilación**: Explicación paso a paso del código descompilado.
- **Vectores de Riesgo / Hallazgos**: Posible malware, vulnerabilidades de corrupción de memoria, credenciales embebidas o puertas traseras.
- **Desconocidos / Pasos Siguientes**: Qué análisis dinámico o depuración adicional sería recomendable.
