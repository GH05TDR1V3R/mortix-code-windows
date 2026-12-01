---
name: code-refactor-clean
description: Refactorización hacia Clean Code, principios SOLID, eliminación de código spaguetti, desacoplamiento y arquitectura hexagonal sin regresiones.
category: code-quality
---

# Metodología de Refactorización Limpia y Arquitectura Robusta

## Principios de Refactorización:
1. **Single Responsibility (SRP)**:
   - Cada clase, módulo o función debe tener un único motivo de cambio. Separar lógica de negocio, acceso a datos y controladores HTTP.
2. **Open/Closed (OCP)**:
   - Extensible mediante interfaces y polimorfismo sin modificar código fuente existente.
3. **Dependency Inversion (DIP)**:
   - Los módulos de alto nivel no deben depender de módulos de bajo nivel; ambos deben depender de abstracciones (interfaces o puertos).
4. **Eliminación de Code Smells**:
   - Funciones gigantes (> 50 líneas): Dividir en subfunciones con nombres expresivos.
   - Long Parameter Lists (> 3-4 parámetros): Agrupar en objetos/interfaces de configuración (DTOs).
   - Anidamiento excesivo (Callback Hell / Pyramid of Doom): Usar cláusulas de guarda (`early return`) y async/await.
   - Números mágicos y cadenas hardcodeadas: Extraer a constantes con nombres de dominio claros.
5. **Seguridad en la Refactorización**:
   - Nunca alterar contratos públicos o interfaces existentes a menos que sea explícitamente solicitado.
   - Garantizar que los tests unitarios sigan pasando tras cada cambio.
