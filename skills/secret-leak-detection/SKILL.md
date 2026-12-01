---
name: secret-leak-detection
description: Detección estricta de credenciales expuestas, tokens JWT, API keys de nube (AWS, GCP, Azure, OpenAI), claves privadas SSH/PGP y contraseñas hardcodeadas.
category: cybersecurity
---

# Metodología de Detección de Fugas de Secretos

## Patrones de Búsqueda Críticos:
1. **API Keys de Nube y Servicios**:
   - AWS: `AKIA[0-9A-Z]{16}` y claves secretas de 40 caracteres.
   - GitHub Tokens: `ghp_[a-zA-Z0-9]{36}`, `gho_...`, `github_pat_...`.
   - OpenAI / OpenRouter: `sk-[a-zA-Z0-9]{48}`, `sk-or-v1-[a-zA-Z0-9]{64}`.
   - Slack / Discord: `xoxb-...`, `xoxp-...`, Webhook URLs con tokens de autenticación.
   - Stripe / Pasarelas: `sk_live_[0-9a-zA-Z]{24}`.
2. **Claves Criptográficas Privadas**:
   - Bloques `-----BEGIN RSA PRIVATE KEY-----`, `-----BEGIN OPENSSH PRIVATE KEY-----`, `-----BEGIN PRIVATE KEY-----`.
3. **Cadenas de Conexión a Bases de Datos**:
   - `postgres://user:password@host:port/db`, `mongodb+srv://user:pass@cluster...`, `mysql://...`.
4. **Archivos que Nunca Deben Commitearse**:
   - `.env`, `id_rsa`, `id_ed25519`, `credentials.json`, `service-account.json`.

## Procedimiento de Auditoría:
- Escanear todos los archivos del repositorio excluyendo `node_modules` y `.git`.
- Para cada coincidencia:
  - Indicar archivo y número de línea.
  - Ofrecer máscara de redacción inmediata (ej: `sk-live-****-1234`).
  - Generar el parche para mover el secreto a variables de entorno (`process.env`) o archivo `.env.example`.
