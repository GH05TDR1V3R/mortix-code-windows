---
name: cryptographic-audit
description: Auditoría de implementaciones criptográficas, hashing, cifrado simétrico/asimétrico, entropía de números aleatorios y almacenamiento seguro de claves.
category: cybersecurity
---

# Metodología de Auditoría Criptográfica

## Puntos Críticos de Evaluación:
1. **Algoritmos Criptográficos Obsoletos**:
   - Reemplazar funciones de hash vulnerables a colisiones como `MD5` y `SHA-1` por `SHA-256`, `SHA-3` o `BLAKE3`.
   - Reemplazar cifradores de bloque inseguros como `DES`, `3DES`, `RC4` o modos `ECB` (Electronic Codebook) por `AES-256-GCM` o `ChaCha20-Poly1305` (cifrado autenticado AEAD).
2. **Generación de Números Aleatorios**:
   - Comprobar que tokens de seguridad, identificadores de sesión y claves usen generadores criptográficamente seguros (`crypto.randomBytes`, `crypto.getRandomValues`) en lugar de `Math.random()` o funciones PRNG lineales predecibles.
3. **Hashing de Contraseñas**:
   - Prohibir funciones rápidas de un solo paso (`SHA-256(password)` o `MD5`).
   - Exigir funciones de derivación de claves que consuman memoria y tiempo ajustables: `Argon2id` (preferida), `bcrypt` (coste >= 12), o `PBKDF2` (mínimo 600,000 iteraciones con SHA-256).
4. **Manejo de IVs y Nonces**:
   - En modos como AES-GCM o AES-CBC, los vectores de inicialización (IV / Nonce) deben ser únicos por cada mensaje. La reutilización de nonces en GCM destruye la autenticidad y confidencialidad.
