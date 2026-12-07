---
id: cap5-derivas
capitulo: 5
parcial: 2
orden: 8
titulo: Derivas de piso y efecto P-Δ
fuente: "CAPITULO 5 Parte 3 IE 2024.pdf, pp. 56-64 (numeración del capítulo)"
relacionados: { modulo: derivas }
---

## Idea clave

:::clave
El análisis con fuerzas reducidas (divididas para R) da desplazamientos **elásticos** δxe que son menores que los reales. Hay que **amplificarlos** para obtener los inelásticos, calcular la **deriva** (desplazamiento relativo entre pisos dividido para la altura) y compararla con el límite de la norma.
:::

## Desplazamiento inelástico

| Norma | Fórmula |
|---|---|
| ASCE 7-16 (12.8.6) | $\delta_{xi} = \dfrac{C_d\,\delta_{xe}}{I_e}$ (5.2) |
| NEC-2015 (NEC-SE-DS 6.3.9) | $\delta_{xi} = 0.75\,R\,\delta_{xe}$ (5.37) |

## Deriva de piso

$$\theta_x = \frac{\delta_{xi} - \delta_{(x-1)i}}{h_{sx}} \le \theta_a\quad(5.36)$$

**Límites NEC (Tabla 8):** hormigón armado, acero y madera: **0.02**; mampostería: **0.01**.

**Límites ASCE 7-16 (Tabla 12.12-1):**

| Estructura | Riesgo I y II | Riesgo III | Riesgo IV |
|---|---|---|---|
| Hasta 4 pisos con tabiques diseñados para la deriva | 0.025 | 0.020 | 0.015 |
| Muros de corte de mampostería en voladizo | 0.010 | 0.010 | 0.010 |
| Otros muros de corte de mampostería | 0.007 | 0.007 | 0.007 |
| Todas las demás estructuras | 0.020 | 0.015 | 0.010 |

En clase, para pórticos especiales resistentes a momento, se usa θa = 0.02.

## Efecto P-Δ

Cuando el edificio se desplaza, las cargas verticales P actúan con excentricidad Δ y generan momentos adicionales.

**ASCE 7-16 (12.8.7):**

$$\alpha = \frac{P_x\,\theta_x\,I_e}{V_x\,C_d}\quad(5.38),\qquad \alpha_{máx} = \frac{0.5}{\beta\,C_d} \le 0.25\quad(5.40)$$

- α ≤ 0.10: se ignora.
- 0.10 < α ≤ αmáx: se amplifican fuerzas y desplazamientos por $1/(1-\alpha)$.
- α > αmáx: la estructura es inestable y debe rediseñarse. Conservadoramente β = 1.

**NEC-2015 (NEC-SE-DS 6.3.8):**

$$Q_i = \frac{P_i\,\Delta_i}{V_i\,h_i}\quad(5.43)$$

- Qi < 0.1: se ignora.
- 0.1 < Qi < 0.3: se multiplica por $f_{P\Delta} = \dfrac{1}{1-Q_i}$ (5.44).
- Qi > 0.3: la estructura es inestable y debe rigidizarse.

## Inercias agrietadas (NEC-SE-DS 6.1.6)

| Elemento | Inercia |
|---|---|
| Vigas | 0.5 Ig |
| Columnas | 0.8 Ig |
| Muros (2 primeros pisos) | 0.6 Ig |
| Muros (pisos superiores) | 1.0 Ig |
| Mampostería | 0.5 Ig |

## Lo que más se confunde

:::confusion
- **Primero se amplifica, después se resta.** La deriva se calcula con desplazamientos inelásticos.
- **NEC usa 0.75R; ASCE usa Cd/Ie.** Con R = 8: NEC amplifica 6 veces; ASCE con Cd = 5.5 amplifica 5.5 veces.
- **P es la carga vertical total sobre el piso**, no solo la del piso.
- **El límite de mampostería es la mitad** (0.01) del de hormigón (0.02) en la NEC.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Derivas por piso frente al límite

:::figura derivas
{}
:::
