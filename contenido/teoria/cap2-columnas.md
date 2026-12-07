---
id: cap2-columnas
capitulo: 2
parcial: 1
orden: 4
titulo: Combinación crítica P-M en columnas
fuente: "CAPÍTULO 2 IE - 2025.pdf, pp. 28-33"
relacionados: { ejemplos: [ej-2-3, ej-2-4], tareas: [tarea-4], modulo: columna }
---

## Idea clave

:::clave
Una columna de pórtico recibe **carga axial y momento** a la vez. Para cada combinación se obtiene el par (P, M) arriba y abajo de la columna, se lee la cuantía necesaria en el **diagrama de interacción** y se diseña con la **mayor**. Esa es la **combinación crítica**.
:::

## Pasos (p. 28)

1. Obtener P y M en la parte **superior** e **inferior** de la columna para D, L y ±E.
2. Combinar según el código. En cada combinación sacar $(P_{us}, M_{us})$ y $(P_{ui}, M_{ui})$ y leer en los ábacos las cuantías $\rho_{us}$ y $\rho_{ui}$.
3. La **mayor cuantía controla**. Si hace falta, considerar la esbeltez (ACI 318-19 sec. 6.6.4).

## Diagrama de interacción

- Curva de pares (φMn, φPn) que la sección resiste, para un armado dado.
- Si el punto $(M_u, P_u)$ queda **dentro** de la curva, la sección resiste.
- Cada cuantía ρ tiene su curva; en los ábacos se interpola.

## Límites de cuantía (Ej. 2.4)

| Norma | Mínima | Máxima |
|---|---|---|
| ACI 318-19 sec. 10.6.1 | 1 % | 8 % |
| ACI 318-19 sec. 18.7.4.1 (sísmico) | 1 % | 6 % |
| NEC-SE-HM sec. 4.3.3 | 1 % | 3 % |

## Ej. 2.3 y 2.4 (resumen)

- Columna exterior izquierda del Ej. 2.1, combinación 1.4D + 1.7L+: $P_{us} = P_{ui} = -11.12$ t (compresión), $M_{us} = +6.03$ t·m, $M_{ui} = -2.81$ t·m.
- Si la combinación crítica da ρ = 1.25 % en una columna de 40 × 40: $A_s = 0.0125 \times 40 \times 40 = 20$ cm² → $n = 20/2.54 = 7.87$ → **8 φ18 mm**.

## Lo que más se confunde

:::confusion
- **Se revisan los dos extremos** de la columna; arriba y abajo los momentos suelen tener signos distintos.
- **No siempre gobierna la carga axial más grande**: una combinación con sismo, aunque tenga menos P, puede pedir más acero por el momento.
- **La cuantía es sobre el área total**: $A_s = \rho\,b\,h$ (no $b\,d$).
- **φ en columnas con estribos es 0.65** y sube hacia 0.90 cuando la sección pasa a estar controlada por tracción.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Columna: sección, zona confinada y diagrama P-M

:::figura columna
{}
:::
