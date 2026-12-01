---
name: test-suite-generator
description: Generación automática de suites de pruebas completas (unitarias, integración, fuzzing y casos límite) con Vitest, Jest o PyTest.
category: code-quality
---

# Metodología de Generación de Pruebas y Cobertura

## Estrategia de Testing (Pirámide de Pruebas):
1. **Pruebas de Casos Ideales (Happy Path)**:
   - Validar que con entradas válidas y esperadas, la función devuelve el resultado exacto.
2. **Pruebas de Casos Límite (Boundary Testing)**:
   - Valores nulos (`null`, `undefined`, `None`).
   - Cadenas vacías, cadenas con espacios en blanco o cadenas gigantescas (Buffer overflows).
   - Enteros máximos/mínimos (`MAX_SAFE_INTEGER`, `-1`, `0`).
   - Arrays vacíos o de un solo elemento.
3. **Pruebas de Seguridad y Entradas Maliciosas (Negative / Fuzzing)**:
   - Payloads de inyección SQL en parámetros de búsqueda (`' OR 1=1 --`).
   - Payloads XSS (`<script>alert(1)</script>`).
   - Caracteres Unicode especiales, null-bytes (`\0`) y secuencias de path traversal (`../../etc/passwd`).
4. **Mocks y Aislamiento**:
   - Aislar llamadas a servicios externos (bases de datos, APIs de terceros, reloj del sistema) usando spies y mocks limpios (`vi.mock`, `jest.spyOn`).
   - Verificar aserciones claras y descriptivas en cada bloque `it()` o `test()`.
