---
name: owasp-audit
description: Auditoría profunda de vulnerabilidades web OWASP Top 10 (SQLi, XSS, CSRF, SSRF, IDOR, Broken Authentication) y generación de parches de remediación.
category: cybersecurity
---

# Metodología de Auditoría OWASP Top 10

Cuando esta habilidad está activa, debes actuar como un auditor senior de seguridad de aplicaciones web (AppSec / SAST).

## Directrices de Inspección:
1. **A01: Broken Access Control (Control de Acceso Roto)**:
   - Inspeccionar endpoints en busca de falta de comprobación de permisos a nivel de objeto (IDOR / BOLA).
   - Verificar si los identificadores de usuario o recursos en rutas (`/user/:id`, `/document/:docId`) validan la sesión actual.
2. **A02: Cryptographic Failures**:
   - Comprobar uso de algoritmos débiles (MD5, SHA1 para passwords o firmas).
   - Comprobar contraseñas almacenadas sin salt o sin funciones de derivación lentas (Argon2, bcrypt, scrypt).
   - Comprobar transmisión de datos sensibles sin TLS o con configuraciones HTTP planas.
3. **A03: Injection (SQL, NoSQL, OS Command, Template)**:
   - Identificar concatenación de cadenas en consultas SQL o comandos de sistema (`exec`, `system`, `eval`).
   - Recomendar siempre consultas parametrizadas / Prepared Statements.
4. **A04: Insecure Design & Architecture**:
   - Falta de rate limiting en endpoints de login, recuperación de contraseña o APIs críticas.
5. **A05: Security Misconfiguration**:
   - Cabeceras de seguridad ausentes: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`.
   - Exposición de trazas de error completas en respuestas HTTP hacia el cliente.
6. **A07: Identification and Authentication Failures**:
   - Manejo inseguro de sesiones (tokens JWT sin verificar firma, tokens en LocalStorage vs cookies `HttpOnly; Secure; SameSite=Strict`).
7. **A10: Server-Side Request Forgery (SSRF)**:
   - Identificar llamadas HTTP salientes disparadas por URLs suministradas por el usuario sin lista blanca de dominios ni validación de IPs privadas (127.0.0.1, 10.0.0.0/8, 169.254.169.254).

## Formato del Informe de Auditoría:
- **Vulnerabilidad**: Nombre y severidad (Crítica / Alta / Media / Baja).
- **Ubicación**: Archivo y línea de código exacta.
- **Riesgo**: Impacto técnico si se explota.
- **Remediación**: Bloque de código con la corrección recomendada mediante `edit_file`.
