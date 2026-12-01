---
name: http-smuggling-audit
description: Auditoría de desincronización de peticiones HTTP (HTTP Request Smuggling, CL.TE, TE.CL, TE.TE) entre proxies inversos (CDN, WAF) y servidores backend.
category: cybersecurity
---

# Metodología de Auditoría de HTTP Request Smuggling

La desincronización HTTP ocurre cuando un proxy frontal (Frontend / CDN / WAF) y un servidor de destino (Backend) interpretan de forma contradictoria los límites de las peticiones HTTP que viajan sobre una misma conexión TCP persistente (Keep-Alive).

## Variantes Principales:
1. **CL.TE (Frontend usa Content-Length, Backend usa Transfer-Encoding)**:
   - El frontend procesa la petición según el encabezado `Content-Length`.
   - El backend procesa el cuerpo según `Transfer-Encoding: chunked`.
   - Si el cuerpo contiene un fragmento de una segunda petición oculta ("smuggled"), el backend la procesa como si fuera el inicio de la siguiente petición de otro usuario.
2. **TE.CL (Frontend usa Transfer-Encoding, Backend usa Content-Length)**:
   - El frontend procesa según `Transfer-Encoding: chunked`.
   - El backend lee solo los bytes indicados por `Content-Length`.
   - Los bytes restantes quedan en el buffer del backend y se concatenan al inicio de la siguiente petición legítima.
3. **TE.TE (Ofuscación de Transfer-Encoding)**:
   - Ambos servidores soportan `Transfer-Encoding`, pero uno de ellos puede ser inducido a ignorarlo mediante ofuscación de cabeceras (ej: `Transfer-Encoding: xchunked`, `Transfer-Encoding : chunked`, o múltiples cabeceras).
4. **H2.CL / H2.TE (HTTP/2 Downgrade Smuggling)**:
   - Peticiones entrantes en HTTP/2 convertidas por el proxy a HTTP/1.1 para el backend. Inyecciones de nuevas líneas (`\r\n`) en pseudo-cabeceras (`:path`, cabeceras personalizadas).

## Medidas Defensivas y Remediación:
- **Priorizar HTTP/2 de extremo a extremo**: Desactivar el downgrade de HTTP/2 a HTTP/1.1 entre el frontend y el backend.
- **Normalización estricta de cabeceras**: Rechazar peticiones ambiguas que contengan tanto `Content-Length` como `Transfer-Encoding`.
- **Desactivar reutilización de conexiones de backend**: Usar conexiones TCP individuales por cada petición entre el proxy y el backend si no se puede garantizar la compatibilidad estricta.
