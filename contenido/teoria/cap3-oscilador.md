---
id: cap3-oscilador
capitulo: 3
parcial: 1
orden: 3
titulo: Efecto del sismo y oscilador de 1 GDL
fuente: "CAPITULO 3 - IE 2024.pdf, pp. 2-13"
relacionados: { ejemplos: [ej-3-1], modulo: ugdl }
---

## Idea clave

:::clave
El suelo se acelera ($\ddot u_g$) y el edificio responde con aceleraciones mayores, del orden de **2 a 4 veces** $\ddot u_g$. Cada piso desarrolla una **fuerza de inercia** $F_i = m_i\,\ddot u_i$ que se concentra en las losas, donde está la masa. Un edificio sencillo se modela como un **oscilador de un grado de libertad** (masa, rigidez y amortiguamiento).
:::

## Niveles de sismo (p. 2)

| Sismo | Prob. de excedencia en 50 años | Período de retorno | TAE |
|---|---|---|---|
| Frecuente (MPE) | 50 % | 75 años | 1.33 % |
| De diseño (DBE) | 10 % | 475 años | 0.21 % |
| Máximo considerado (MCE) | 2 % | 2475 años | 0.04 % |

- TAE = tasa anual de excedencia = 1 / período de retorno. El DBE ≈ 2/3 del MCE.
- Guayaquil: aceleración en roca **0.40 g** (NEC-2015); el CEC 2001 usaba 0.30 g.
- Los suelos blandos **amplifican** la aceleración.

## Fuerza de inercia y deriva (p. 6)

$$F_i = m_i\,\ddot u_i,\qquad m_i = \frac{W_i}{g} \qquad (3.1)$$

$$\theta_i = \frac{\Delta_i - \Delta_{i-1}}{h_i} \le \theta_{adm} \qquad (3.2)$$

Los códigos se fijan en cuatro cosas: **sistema estructural**, **nivel de fuerzas**, **derivas admisibles** y **detallamiento**.

:::esquema oscilador
:::

## Período, frecuencia y amortiguamiento (p. 7 y 10)

- **T**: tiempo de un ciclo completo. T grande → estructura **flexible** (edificio alto); T pequeño → **rígida** (edificio bajo).
- $\omega_n = 2\pi/T$ (3.4); con rigidez: $T = 2\pi\sqrt{m/k}$; $f = 1/T$.
- **Amortiguamiento crítico**: el mínimo para que el sistema no oscile: $C_c = 2m\omega_n$ (3.3).
- **Razón de amortiguamiento**: $\beta = C/C_c$ (3.5) → $C = \beta\,C_c$ (3.6).
- Valores típicos: **β = 5 %** en hormigón armado; **2-3 %** en acero.

## Seudo-velocidad y seudo-desplazamiento (p. 10)

$$S_v = \frac{S_a}{\omega_n} = \frac{T\,S_a}{2\pi} \quad (3.7)\qquad S_d = \frac{S_a}{\omega_n^2} = \frac{T^2 S_a}{4\pi^2} \quad (3.8)$$

- $S_a$ se relaciona con el **cortante basal** máximo.
- $S_v$, con la **energía de deformación** máxima.
- $S_d$ es el **desplazamiento** de la masa.

## Ej. 3.1 y 3.2 (espectro de El Centro 1940; p. 11-13)

| Estructura | W (kip) | T (s) | β | Sa (pie/s²) | F = (W/g)·Sa | F/W | H (pie) | Mv = F·H |
|---|---|---|---|---|---|---|---|---|
| Tanque de agua | 720 | 0.5 | 5 % | 26.25 | 587 kip | 0.82 | 50 | 29 350 kip·pie |
| Restaurante | 2400 | 1.0 | 10 % | 11.25 | 838.51 kip | 0.35 | 250 | 209 627.5 kip·pie |

El cortante basal es $V = F$ y el **momento de volcamiento** es $M_v = F\cdot H$ (3.9). Se usa g = 32.2 pie/s².

## Lo que más se confunde

:::confusion
- **F/W es igual a Sa/g**: el porcentaje del peso coincide con el porcentaje de la gravedad.
- **Más amortiguamiento → menor Sa** para el mismo T.
- **ωn está en rad/s** y **f en Hz**: $\omega_n = 2\pi f$.
- **Sv y Sd son "seudo"**: salen de Sa con fórmulas, no del registro directo.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Oscilador de 1 GDL y su vibración libre

:::figura ugdl
{}
:::
