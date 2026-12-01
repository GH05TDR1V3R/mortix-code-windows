---
name: smart-contract-audit
description: Auditoría de seguridad en Smart Contracts Solidity y EVM (Reentrancy, control de acceso, integer overflow/underflow, tx.origin, flash loans y MEV).
category: cybersecurity
---

# Metodología de Auditoría de Smart Contracts (Solidity & EVM)

## Puntos Críticos de Seguridad en Solidity:
1. **Reentrancy (Reentrada Clásica y Cross-Function)**:
   - Identificar llamadas externas de bajo nivel (`msg.sender.call{value: amount}("")`) antes de actualizar el estado interno (saldo del usuario).
   - **Remediación**:
     - Aplicar siempre el patrón **Checks-Effects-Interactions (CEI)**: Verificar condiciones -> Modificar estado interno -> Realizar llamada externa.
     - Implementar modificadores `nonReentrant` de OpenZeppelin (`ReentrancyGuard`).
2. **Control de Acceso Inadecuado**:
   - Funciones críticas (retiro de fondos, cambio de parámetros, acuñación/minting) que carecen de modificadores como `onlyOwner` o control basado en roles (`AccessControl`).
   - Funciones declaradas como `public` o `external` cuando deberían ser `internal` o `private`.
3. **Uso Peligroso de `tx.origin` para Autenticación**:
   - Nunca usar `require(tx.origin == owner)` para autorizar transferencias o acciones críticas (vulnerable a phishing mediante contratos intermediarios). Usar siempre `msg.sender`.
4. **Desbordamientos Aritméticos**:
   - En Solidity `< 0.8.0`, comprobar el uso estricto de `SafeMath`. En versiones `>= 0.8.0`, comprobar que bloques `unchecked` no contengan operaciones matemáticas manipulables por el usuario.
5. **Ataques de Manipulación de Oráculos y Préstamos Rápidos (Flash Loans)**:
   - Evitar consultar reservas directas de pools AMM (ej: `getReserves()` en Uniswap) como fuente de precio spot (fácilmente manipulable en una sola transacción). Usar oráculos TWAP o Chainlink Price Feeds.
