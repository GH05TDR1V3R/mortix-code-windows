---
name: api-security-audit
description: Auditoría de seguridad para APIs REST, GraphQL y microservicios (BOLA, autenticación JWT, rate limiting, validación de schemas y cabeceras CORS).
category: cybersecurity
---

# Metodología de Auditoría de APIs (OWASP API Security Top 10)

## Puntos de Control Obligatorios:
1. **API1: Broken Object Level Authorization (BOLA / IDOR)**:
   - Comprobar que al consultar `/api/recurso/:id`, el backend valide explícitamente que el objeto pertenece al `userId` del token de sesión.
2. **API2: Broken Authentication**:
   - Inspeccionar el ciclo de vida del JWT:
     - Algoritmo forzado (evitar vulnerabilidad `alg: "none"`).
     - Validación de expiración (`exp`), emisor (`iss`) y audiencia (`aud`).
     - Firma criptográfica verificada con clave secreta robusta (no cadenas cortas como "secret" o "123456").
3. **API3: Broken Object Property Level Authorization (Mass Assignment)**:
   - Validar que los endpoints de actualización (`PUT`, `PATCH`, `POST`) filtren campos sensibles (`isAdmin`, `role`, `verified`) mediante un schema estricto (Zod, Joi, DTOs).
4. **API4: Unrestricted Resource Consumption (Rate Limiting & DoS)**:
   - Presencia de middleware de rate limiting (ej: `express-rate-limit`) en rutas de autenticación y operaciones costosas.
   - Paginación forzada en listados (evitar `SELECT *` sin `LIMIT`).
5. **API7: Server-Side Request Forgery en Webhooks / Integraciones**:
   - Validación y bloqueo de direcciones de loopback o metadatos de nube en URLs recibidas por la API.
6. **API8: Security Misconfiguration (CORS Inseguro)**:
   - Comprobar que `Access-Control-Allow-Origin` no esté configurado como `*` junto con `Access-Control-Allow-Credentials: true`.
