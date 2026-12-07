---
id: cap2-cargas-combinaciones
capitulo: 2
parcial: 1
orden: 2
titulo: Cargas, combinaciones y factores φ
fuente: "CAPÍTULO 2 IE - 2025.pdf, pp. 6-11"
relacionados: { tareas: [tarea-2, tarea-3, tarea-4], modulo: cargas }
---

## Idea clave

:::clave
En el **diseño por resistencia** las cargas se **mayoran** (factores γ) y la resistencia se **reduce** (factor φ): $\phi R_n \ge \sum \gamma_i Q_i$ (2.20). Cada código da su propia lista de combinaciones; se diseña con la que produce el efecto más desfavorable (la que **gobierna**).
:::

## Nomenclatura de cargas (p. 6-7)

| Símbolo | Carga |
|---|---|
| D | Muerta (peso propio y elementos fijos) |
| L / Lr | Viva / viva de cubierta |
| E | Sismo |
| W | Viento |
| S, R | Nieve (granizo en la NEC), lluvia |
| H, F | Empuje de suelo / fluidos |
| T | Temperatura, asentamientos, flujo plástico |

## Combinaciones (p. 8-10)

### NEC-2015 (NEC-SE-CG sec. 3.4.3)

| N.º | Combinación |
|---|---|
| (2.13) | 1.4D |
| (2.14) | 1.2D + 1.6L + 0.5(Lr ó S ó R) |
| (2.15) | 1.2D + 1.6(Lr ó S ó R) + (L ó 0.5W) |
| (2.16) | 1.2D + 1.0W + L + 0.5(Lr ó S ó R) |
| (2.17) | 1.2D + 1.0E + L + 0.2S |
| (2.18) | 0.9D + 1.0W |
| (2.19) | 0.9D + 1.0E |

Excepción 1: en (2.15), (2.16) y (2.17) el factor de L puede ser **0.5** si $L_o \le 4.8$ kN/m² (0.5 t/m²), salvo estacionamientos y reuniones públicas. La NEC **no** incluye el sismo vertical, excepto en voladizos.

### ASCE 7-22 (sec. 2.3), con solo D, L, Lr y E

| N.º | Combinación | Comentario del profesor |
|---|---|---|
| (2.1) | 1.4D | No crítica |
| (2.2) | 1.2D + 1.6L + 0.5Lr | Gravitacional, todos los pisos menos la terraza |
| (2.3) | 1.2D + 1.6Lr + 0.5L | Gravitacional en la terraza |
| (2.5d) | (1.2 + 0.2SDS)D + ρQE + 0.5L | Gravedad + sismo; QE con el mismo signo de D |
| (2.7a) | (0.9 − 0.2SDS)D + ρQE | Muerta + sismo; QE con signo opuesto a D |

$E = E_h + E_v$, $E_h = \rho Q_E$, $E_v = 0.2S_{DS}D$; ρ es el factor de redundancia.

### CEC 2001 (sec. 9.2)

$1.4D + 1.7L$ (2.8) · $0.75(1.4D + 1.7L + 1.87E)$ (2.9a) · $0.9D + 1.43E$ (2.10a). Salen de las de viento reemplazando W por 1.1E.

## Factores de reducción φ (ACI 318-19 tabla 21.2.1; p. 11)

| Caso | φ |
|---|---|
| Controlada por tracción (flexión) | 0.90 |
| Compresión con espiral | 0.75 |
| Compresión, otros (estribos) | 0.65 |
| Corte (Cap. 1 p. 14) | 0.75 |
| Longitudes de desarrollo | 1.0 |
| Corte en pórticos o muros especiales que resisten sismo (condición $V_u/\phi \le V_e$) | 0.60 |
| Corte en nudos | 0.85 |

## Lo que más se confunde

:::confusion
- **0.9D + E** existe para el caso en que la carga muerta **ayuda** a resistir (volcamiento, tracción en columnas).
- **E se evalúa en los dos sentidos** (+E y −E).
- **El 0.5L de la NEC es opcional** y no aplica en estacionamientos ni en reuniones públicas.
- **CEC usa 1.4D + 1.7L**; la NEC y el ASCE usan 1.2D + 1.6L.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Cargas y la combinación que gobierna

:::figura cargas
{}
:::
