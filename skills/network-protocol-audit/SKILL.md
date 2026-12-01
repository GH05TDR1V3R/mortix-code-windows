---
name: network-protocol-audit
description: Auditoría de protocolos de red, configuración TLS/SSL, puertos expuestos, detección de protocolos inseguros y análisis de capturas de tráfico.
category: cybersecurity
---

# Metodología de Auditoría de Redes y Protocolos

## Verificaciones Esenciales:
1. **Configuración de TLS / Transporte Seguro**:
   - Forzar uso exclusivo de **TLS 1.2 y TLS 1.3**.
   - Desactivar SSLv2, SSLv3, TLS 1.0 y TLS 1.1.
   - Prohibir suites de cifrado débiles (suites con CBC en TLS 1.2, RC4, DES, suites sin Forward Secrecy).
   - Validar verificación estricta de certificados (`rejectUnauthorized: true` en Node.js; nunca ignorar errores SSL).
2. **Protocolos Planos vs Cifrados**:
   - Detectar uso de protocolos en texto claro en lugar de sus equivalentes seguros:
     - `HTTP` -> `HTTPS`
     - `Telnet` -> `SSH`
     - `FTP` -> `SFTP / FTPS`
     - `DNS` plano -> `DoH` / `DoT`
     - `LDAP` -> `LDAPS`
3. **Validación de Conexiones de Base de Datos**:
   - Exigir parámetros SSL/TLS obligatorios (`sslmode=require` o `ssl: { rejectUnauthorized: true }`) en clientes de PostgreSQL, MySQL o Redis.
