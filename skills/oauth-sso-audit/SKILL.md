---
name: oauth-sso-audit
description: Auditoría de flujos de autenticación OAuth 2.0 y OpenID Connect (validación de redirect_uri, parámetro state anti-CSRF, PKCE, fuga de access tokens).
category: cybersecurity
---

# Metodología de Auditoría OAuth 2.0 & OpenID Connect (SSO)

## Puntos Clave de Inspección:
1. **Validación de `redirect_uri`**:
   - Comprobar que el Authorization Server no use coincidencia basada en comodines (`https://*.example.com` o coincidencia parcial de rutas).
   - Validar que no existan vulnerabilidades de Open Redirect en el dominio permitido que permitan robar códigos de autorización (`code`) o tokens.
2. **Protección Anti-CSRF mediante el parámetro `state`**:
   - Verificar que el cliente genere un valor de `state` aleatorio, criptográficamente seguro y vinculado a la sesión del navegador.
   - El backend debe validar que el `state` recibido en el callback coincida exactamente con el guardado en la sesión.
3. **Uso Obligatorio de PKCE (Proof Key for Code Exchange)**:
   - En Single Page Applications (SPAs) y aplicaciones móviles (clientes públicos), es obligatorio usar el flujo Authorization Code con PKCE (`code_challenge` y `code_verifier`).
   - Evitar por completo el flujo `Implicit Grant` (`response_type=token`), ya que expone los tokens directamente en los fragmentos de la URL (`#access_token=...`).
4. **Verificación Criptográfica de Tokens JWT (ID Tokens / Access Tokens)**:
   - Validar la firma mediante JWKS (`/.well-known/jwks.json`).
   - Prohibir la aceptación de tokens con `"alg": "none"`.
   - Validar estrictamente los claims `aud` (audience), `iss` (issuer) y `exp` (expiration).
