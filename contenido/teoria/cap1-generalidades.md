---
id: cap1-generalidades
capitulo: 1
parcial: 1
orden: 1
titulo: Ingeniería estructural y sistemas estructurales
fuente: "CAPITULO 1- IE 2024.pdf, pp. 1-8 y 18-26"
relacionados: { tareas: [tarea-1] }
---

## Idea clave

:::clave
Una **estructura** es un sistema de miembros conectados que resiste cargas. El **análisis estructural** calcula tres cosas: **reacciones** (para diseñar la cimentación), **fuerzas internas** (para diseñar los elementos) y **deformaciones** (para comprobar que la estructura sea funcional).
:::

## Los tres campos de la ingeniería estructural (p. 2-4)

| Campo | Para qué | Cuándo |
|---|---|---|
| **Diseño estructural** | Producir una estructura segura, funcional y económica | Edificios nuevos (este curso) |
| **Rehabilitación** (reforzamiento) | Dar más resistencia y/o ductilidad | Edificios existentes, en el país típicamente anteriores a 1970 |
| **Sistemas de protección** | Reducir lo que el sismo le hace a la estructura | Aislamiento de base (ASB), control activo (CA), control pasivo con disipadores (CP) |

**Ductilidad**: capacidad de deformarse en el rango inelástico antes de fallar.

### Pasos del diseño estructural (p. 2)

1. **Arreglo estructural**: sistema vertical (pórticos, muros), sistema horizontal (tipo de losa) y material.
2. **Cargas**: según los códigos.
3. **Predimensionamiento**: dimensiones preliminares.
4. **Análisis**: fuerzas internas, reacciones y deformaciones (SAP2000, ETABS).
5. **Diseño**: resistencia ≥ fuerza interna (seguro); deformación ≤ permisible (funcional); costo mínimo (económico).
6. **Planos** y supervisión.

### Pasos de la rehabilitación (p. 3)

1. Identificar las estructuras que la necesitan.
2. Levantamiento: dimensiones, armadura (número y diámetro de varillas) y materiales (f'c, f'm, fy).
3. Análisis estructural.
4. Verificar resistencia y serviciabilidad.
5. Elegir el tipo de rehabilitación.
6. Seguir como en el diseño, pasos 3 a 6.

## Elementos estructurales (p. 5-6)

| Elemento | Fuerza interna principal |
|---|---|
| Tirante (tensor) | Tensión |
| Poste o columna (puntal si está inclinado) | Compresión |
| Viga | Flexión |
| Viga-columna | Carga axial + momento |

## Tipos de estructuras (p. 7-8, 18-20)

- **Esqueletales** (solo barras): pórtico o marco, parrilla (solo vigas; flexión, corte y torsión), viga continua, armadura (cargas en los nudos, solo fuerzas axiales).
- **De superficie** (espesor pequeño frente a las otras dimensiones): membranas (tensión pura), placas y cascarones.
- **Esenciales**: diseñadas con criterios especiales: hospitales, policía, bomberos, cuarteles.

## Clasificación de edificios (p. 21-25)

- **Por ocupación**: residencial, comercial, industrial, institucional, especial, mixto.
- **Categoría de riesgo (ASCE 7-22)**: I (peligro bajo a la vida), II (todas las demás), III (peligro sustancial o sustancias peligrosas), IV (esenciales o muy tóxicas).
- **NEC-2015**: tabla 6 de la sección 4.1 (NEC-SE-DS), que da el factor de importancia I.
- Además: por altura, por material (hormigón, mampostería, acero, madera, compuesto), por sistema estructural (A a H, capítulo 5) y por configuración (regular o irregular).

## Lo que más se confunde

:::confusion
- **Rehabilitar no es diseñar de nuevo**: primero hay que levantar lo que existe (dimensiones, varillas, materiales).
- **Aislamiento de base ≠ disipadores.** El aislador separa el edificio del suelo en la cimentación; el disipador absorbe energía dentro de la estructura (control pasivo). El control activo necesita sensores, computadores y actuadores.
- **Viga-columna** es el elemento con carga axial **y** momento; una columna de pórtico real casi siempre trabaja así.
- La categoría **IV** es la de las estructuras esenciales, no la I.
:::
