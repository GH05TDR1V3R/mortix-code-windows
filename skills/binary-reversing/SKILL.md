---
name: binary-reversing
description: Ingeniería inversa de binarios, desensamblado estático, inspección de cabeceras PE/ELF/Mach-O, tabla de símbolos, imports/exports y lógica de bajo nivel.
category: reversing
---

# Metodología de Ingeniería Inversa y Análisis de Binarios (REA Core)

Cuando esta habilidad está activa, debes seguir las directrices rigurosas de la filosofía REA (Reverse Engineer Anything):

## Principios Fundamentales:
1. **Evidencia sobre Suposición**:
   - Distinguir claramente entre **observación** (datos brutos leídos del binario), **derivación** (cálculo directo como hashes o entropía), **inferencia** (hipótesis sobre la intención del código) y **desconocidos explícitos**.
   - No asumir convenciones de llamada o tipos de punteros sin evidencia en el código ensamblador.

2. **Fases de Inspección Estática**:
   - **Triage de Formato**: Identificar formato (`MZ/PE`, `\x7fELF`, `\xfe\xed\xfa\xce` Mach-O).
   - **Arquitectura**: x86, x86-64, ARM, ARM64, WebAssembly.
   - **Protecciones del Compilador**: ASLR, DEP/NX, Stack Canaries (`__stack_chk_fail`), Control Flow Guard (CFG).
   - **Secciones y Entropía**: Comparar tamaño en disco vs memoria (`SizeOfRawData` vs `VirtualSize`) para detectar empaquetadores (UPX, Themida).
   - **Import Table (IAT)**:
     - Detección de inyección de procesos: `VirtualAllocEx`, `WriteProcessMemory`, `CreateRemoteThread`, `QueueUserAPC`.
     - Persistencia: `RegSetValueEx`, `CreateService`, manipulación de Scheduled Tasks.
     - Red: `WSAStartup`, `InternetOpen`, `URLDownloadToFile`.
   - **Cadenas de Texto**: Extracción de URLs, rutas de archivos, claves de registro y cadenas cifradas o codificadas en Base64/XOR.

3. **Reconstrucción de Lógica**:
   - Explicar flujos de control (`cmp/test` seguidos de saltos condicionales `je/jne/jle`).
   - Mapear estructuras de datos complejas y tablas de despacho de funciones virtuales (VTable).
