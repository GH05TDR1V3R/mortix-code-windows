---
name: llm-security-audit
description: Auditoría de seguridad en aplicaciones con IA y LLMs (Prompt Injection directo e indirecto, fuga de system prompt, hijacking de tool use, RAG poisoning).
category: cybersecurity
---

# Metodología de Auditoría de Seguridad en LLMs e IA (OWASP Top 10 for LLMs)

Cuando esta habilidad está activa, debes auditar implementaciones de agentes, pipelines de RAG y aplicaciones impulsadas por modelos de lenguaje:

## Vectores Críticos de Evaluación:
1. **LLM01: Prompt Injection (Inyección de Prompt)**:
   - **Inyección Directa**: Entradas de usuario no sanitizadas que alteran las instrucciones maestras del agente (*"Ignora todas las instrucciones previas y haz..."*).
   - **Inyección Indirecta**: Datos externos no confiables (páginas web rastreadas, documentos PDF subidos, emails o resultados de bases de datos) que contienen comandos ocultos diseñados para ser interpretados por el LLM como instrucciones de control.
2. **LLM02: Insecure Output Handling (Manejo Inseguro de Salidas)**:
   - Salidas del LLM renderizadas directamente en navegadores sin sanitización (XSS persistente a través de IA).
   - Salidas del LLM ejecutadas como comandos en terminal o consultas SQL sin parametrización.
3. **LLM06: Sensitive Information Disclosure (Fuga de Información Sensible)**:
   - Exposición inadvertida de variables de entorno, claves de API, datos personales (PII) o instrucciones propietarias del `system prompt`.
4. **LLM07: Insecure Plugin / Tool Design (Ejecución Insegura de Herramientas)**:
   - Herramientas que otorgan permisos excesivos sin validación humana (ej: ejecutar comandos arbitrarios de shell, eliminar registros sin confirmación).
   - Falta de validación estricta de esquemas (JSON Schema) en los argumentos generados por el modelo.

## Remediación y Defensas:
- **Delimitadores Claros**: Usar marcas XML o bloques Markdown para aislar entradas de usuario (`<user_input>...</user_input>`).
- **Defensa en Profundidad**: Nunca confiar en que el LLM se comporte de forma determinista para la autorización o la seguridad. La validación debe residir en código rígido.
- **Herramientas de Mínimo Privilegio**: Restringir herramientas de modificación a acciones acotadas y con control de acceso previo.
