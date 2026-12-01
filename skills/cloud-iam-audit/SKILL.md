---
name: cloud-iam-audit
description: Auditoría de configuraciones cloud (AWS, Azure, GCP), políticas IAM de mínimo privilegio, buckets S3 expuestos, roles sobreprivilegiados y seguridad en la nube.
category: infrastructure
---

# Metodología de Auditoría Cloud & IAM

## Puntos Clave de Detección:
1. **Políticas IAM Sobreprivilegiadas**:
   - Detección de permisos comodín (`"Action": "*"` o `"Resource": "*"`).
   - Roles con permisos de escalada de privilegios (ej: `iam:CreatePolicyVersion`, `iam:AttachUserPolicy`, `iam:PassRole` combinado con `lambda:CreateFunction`).
2. **Almacenamiento de Objetos Expuesto (S3 / Blob Storage / Cloud Storage)**:
   - Buckets con políticas públicas (`"Principal": "*"` con `"Effect": "Allow"`).
   - Bloqueo de acceso público (Block Public Access) desactivado.
   - Cifrado en reposo (SSE-KMS / SSE-S3) desactivado.
3. **Grupos de Seguridad y Reglas de Firewall**:
   - Puertos de administración expuestos a todo Internet (`0.0.0.0/0`):
     - Puerto 22 (SSH)
     - Puerto 3389 (RDP)
     - Puertos de bases de datos: 3306 (MySQL), 5432 (PostgreSQL), 6379 (Redis), 27017 (MongoDB).
4. **Metadatos de Instancia (IMDS)**:
   - Forzar uso de IMDSv2 en AWS (proteger contra vulnerabilidades SSRF mediante token de sesión obligatorio).
