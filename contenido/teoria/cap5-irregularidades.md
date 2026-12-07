---
id: cap5-irregularidades
capitulo: 5
parcial: 2
orden: 7
titulo: Irregularidades en planta y elevación (φP, φE)
fuente: "CAPITULO 5 Parte 3 IE 2024.pdf, pp. 53-55 (numeración del capítulo)"
relacionados: { modulo: irregularidades }
---

## Idea clave

:::clave
Una estructura irregular se comporta peor en el sismo que una regular. La NEC castiga cada irregularidad con un coeficiente **φ = 0.9** que aumenta el cortante basal, porque va en el denominador: $C_s = I\,S_a/(R\,\phi_P\,\phi_E)$.
:::

## Irregularidades en planta (NEC-SE-DS, Tabla 13)

| Tipo | Nombre | Condición | φPi |
|---|---|---|---|
| 1 | Torsional | $\Delta > 1.2\,\dfrac{\Delta_1+\Delta_2}{2}$ | 0.9 |
| 2 | Retrocesos excesivos en las esquinas | $A > 0.15\,B$ y $C > 0.15\,D$ | 0.9 |
| 3 | Discontinuidades en el sistema de piso | $C \times D > 0.5\,A \times B$, o $(C \times D + C \times E) > 0.5\,A \times B$ | 0.9 |
| 4 | Ejes estructurales no paralelos | Ejes no paralelos a los ejes principales | 0.9 |

## Irregularidades en elevación (NEC-SE-DS, Tabla 14)

| Tipo | Nombre | Condición | φEi |
|---|---|---|---|
| 1 | Piso flexible | $K_c < 0.70\,K_D$, o $K_c < 0.80\,\dfrac{K_D+K_E+K_F}{3}$ | 0.9 |
| 2 | Distribución de masa | $m_D > 1.5\,m_E$ o $m_D > 1.5\,m_C$ (no aplica a una cubierta más liviana) | 0.9 |
| 3 | Irregularidad geométrica | $a > 1.3\,b$ | 0.9 |

- Δ: deriva máxima en un extremo de la planta; Δ1 y Δ2 en los dos extremos.
- A, B, C, D, E: dimensiones de la planta y de la abertura o del retroceso, según el esquema de la norma.

## ASCE 7-16

Las Tablas 12.3-1 (planta) y 12.3-2 (elevación) describen irregularidades parecidas, pero el ASCE no usa φ: impone requisitos adicionales de análisis y diseño.

## Lo que más se confunde

:::confusion
- **φ menor que 1 aumenta la fuerza.** Va dividiendo.
- **Estructura regular: φP = φE = 1.** Es lo que se usa en los ejemplos de clase.
- **Piso flexible = rigidez, irregularidad de masa = peso, geométrica = dimensiones en planta del sistema resistente.** Se confunden en los exámenes.
:::
