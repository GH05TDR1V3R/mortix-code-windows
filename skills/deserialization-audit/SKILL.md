---
name: deserialization-audit
description: Detección y prevención de deserialización insegura en Python (pickle/yaml), Java (ObjectInputStream/Jackson), PHP (unserialize) y Node.js.
category: cybersecurity
---

# Metodología de Auditoría de Deserialización Insegura

La deserialización de datos no confiables es una de las vulnerabilidades más críticas (Remote Code Execution directo mediante cadenas de gadgets).

## Lenguajes y Patrones Inseguros:
1. **Python**:
   - `pickle.loads()`, `_pickle.loads()`, `cPickle`: NUNCA deben usarse para deserializar datos provenientes de usuarios.
   - `yaml.load()` sin `Loader=yaml.SafeLoader` (permite ejecución arbitraria de código mediante constructores `!!python/object`).
   - `shelve`, `marshal`: Inseguros para datos de red.
   - **Remediación**: Usar formatos estandarizados como `json.loads()` o bibliotecas seguras de esquemas (`pydantic`).
2. **Java**:
   - Uso de `java.io.ObjectInputStream.readObject()` en sockets o parámetros HTTP. Cadenas de explotación de Apache Commons Collections, Spring Beans o RMI.
   - Tipado polimórfico inseguro en bibliotecas JSON (ej: `enableDefaultTyping()` en Jackson, `@type` en Fastjson).
   - **Remediación**: Evitar serialización nativa de Java; usar `ValidatingObjectInputStream` con lista blanca de clases o migrar a JSON/Protocol Buffers.
3. **PHP**:
   - `unserialize($userInput)`: Explotación mediante POP gadgets (`__destruct`, `__wakeup`, `__toString`).
   - **Remediación**: Usar `json_decode()` o especificar `['allowed_classes' => false]`.
4. **Node.js**:
   - Librerías como `node-serialize` (`unserialize`) que permiten ejecución de funciones anónimas (`_$$ND_FUNC$$_...`).
