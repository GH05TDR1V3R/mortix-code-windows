---
name: privilege-escalation-audit
description: Auditoría de vectores de escalada de privilegios en sistemas Linux y Windows (SUID/SGID, sudoers, unquoted service paths, SeImpersonatePrivilege, cron/scheduled tasks).
category: cybersecurity
---

# Metodología de Auditoría de Escalada de Privilegios Local (LPE)

## Entornos Linux:
1. **Binarios con bit SUID/SGID**:
   - Inspeccionar binarios con permisos `chmod u+s` (propietario root).
   - Cruzar la lista con binarios estándar de **GTFOBins** que permitan escapes a shell o lectura/escritura arbitraria (ej: `find`, `vim`, `bash`, `cp`, `nmap`).
2. **Configuración de `/etc/sudoers`**:
   - Directivas peligrosas como `NOPASSWD: ALL` o comodines amplios en comandos ejecutables con sudo.
   - Presencia de directivas `env_keep` que preserven variables de entorno críticas como `LD_PRELOAD` o `LD_LIBRARY_PATH`.
3. **Tareas Cron y Permisos de Archivos**:
   - Scripts o binarios ejecutados por `root` en cron que tengan permisos de escritura para usuarios estándar (`chmod 777`).
   - Rutas relativas en scripts de cron en lugar de rutas absolutas.

## Entornos Windows:
1. **Rutas de Servicio Sin Comillas (Unquoted Service Paths)**:
   - Servicios de Windows cuya ruta de ejecutable contenga espacios y no esté delimitada por comillas dobles (ej: `C:\Program Files\My Service\service.exe` permite plantar `C:\Program.exe`).
2. **Permisos de Servicio Débiles**:
   - Binarios de servicios con permisos de escritura para `Users` o `Everyone`.
3. **Privilegios de Token Peligrosos**:
   - `SeImpersonatePrivilege` o `SeAssignPrimaryTokenPrivilege`: Permite suplantar tokens de clientes autenticados (técnicas tipo Potato / RottenPotato / JuicyPotato en servicios de red como IIS o SQL Server).
   - `SeBackupPrivilege` / `SeRestorePrivilege`: Permite leer archivos sensibles del sistema (SAM, SYSTEM, NTDS.dit) eludiendo ACLs.
