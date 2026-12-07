---
id: cap5-distribucion-vertical
capitulo: 5
parcial: 2
orden: 3
titulo: Distribución vertical de fuerzas sísmicas
fuente: "CAPITULO 5 Parte 1 IE 2024.pdf, pp. 22-30"
relacionados: { ejemplos: [ej-5-3], tareas: [tarea-8], modulo: cortante }
---

## Idea clave

:::clave
El cortante basal V se reparte entre los pisos: le toca más fuerza a los pisos **más pesados y más altos**. El cortante de cada piso es la suma de las fuerzas de ese piso y de todos los de arriba.
:::

:::esquema fuerzas-piso
:::

## Fórmulas

**ASCE 7-16 (12.8.3) y NEC-SE-DS (6.3.5):**

$$F_x = C_{vx}\,V,\qquad C_{vx} = \frac{w_x\,h_x^{\,k}}{\sum w_i\,h_i^{\,k}}\quad(5.22,\ 5.23)$$

| Período | k |
|---|---|
| T ≤ 0.5 s | 1 |
| 0.5 s < T < 2.5 s | $k = 0.75 + 0.5\,T$ |
| T ≥ 2.5 s | 2 |

(5.24). La forma $k = 0.5\,(T-0.5)+1$ que aparece en el capítulo es la misma recta.

- Con k = 1 la distribución es triangular: $F_i = \dfrac{W_i\,h_i}{\sum W h}\,V$ (5.21).
- Cortante de piso: $V_x = \sum_{i \ge x} F_i$. En la base se recupera V.
- El CEC 2001 agregaba una fuerza en el tope $F_t = 0.07\,T\,V \le 0.25\,V$ (cero si T ≤ 0.7 s). La NEC-2015 y el ASCE ya no la usan.

## Cómo se ordena el cálculo (tabla del cuaderno)

| Piso | h (m) | W (t) | W·h^k | Cv | F (t) | V (t) |
|---|---|---|---|---|---|---|
| último | | | | | | F |
| … | | | | | | suma |
| 1 | | | | | | V basal |

Se llena de arriba hacia abajo. La suma de la columna Cv debe dar 1.

## Lo que más se confunde

:::confusion
- **h es la altura desde la base, no la altura de entrepiso.** En el Ej. 5.3 el piso 2 está a 7 m, no a 3 m.
- **k depende del período de cada dirección.** En el Ej. 5.3: kx = 1.02 y ky = 1.0.
- **F y V no son lo mismo.** F es la fuerza aplicada en el piso; V es el cortante acumulado que resiste ese entrepiso.
- **La cubierta pesa menos** (no tiene la misma carga muerta), así que su W es distinto al de los otros pisos.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Fuerzas por piso y cortante de entrepiso

:::figura cortante
{ "objetivo": "distribucion" }
:::
