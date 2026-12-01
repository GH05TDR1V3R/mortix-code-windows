---
name: docker-hardened
description: Hardening de contenedores Docker, Dockerfile seguro, multi-stage builds, ejecución sin root (non-root user), imágenes mínimas (distroless/alpine) y reducción de superficie de ataque.
category: infrastructure
---

# Metodología de Hardening de Contenedores Docker

## Reglas Obligatorias en Dockerfile:
1. **Ejecución como Usuario No-Root**:
   - Crear un usuario y grupo dedicado sin privilegios (ej: `RUN addgroup -S app && adduser -S app -G app`).
   - Declarar `USER app` antes del comando `CMD` o `ENTRYPOINT`. Nunca ejecutar procesos en producción como `root`.
2. **Multi-Stage Builds (Construcción Multi-Etapa)**:
   - Separar el entorno de compilación (con compiladores, cabeceras y devDependencies) de la imagen final de producción.
   - En la imagen final, copiar exclusivamente los artefactos compilados y dependencias de runtime.
3. **Imágenes Base Mínimas**:
   - Preferir imágenes `distroless` (Google Container Tools) o `alpine` / `slim` para minimizar herramientas de shell y utilidades explotables (`curl`, `wget`, `bash`).
4. **Montajes Seguros y Secretos**:
   - Nunca usar `COPY .env` o hardcodear contraseñas en directivas `ENV`.
   - Usar `--mount=type=secret` de BuildKit para credenciales necesarias durante la construcción.
5. **Directivas de Seguridad en docker-compose**:
   - Montar el sistema de archivos raíz como de solo lectura (`read_only: true`).
   - Desactivar escalada de privilegios (`security_opt: ["no-new-privileges:true"]`).
   - Eliminar capacidades del kernel no deseadas (`cap_drop: ["ALL"]`, añadir solo necesarias como `NET_BIND_SERVICE`).
