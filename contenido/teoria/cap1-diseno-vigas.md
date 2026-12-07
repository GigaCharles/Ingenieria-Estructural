---
id: cap1-diseno-vigas
capitulo: 1
parcial: 1
orden: 3
titulo: Predimensionado y diseño de vigas
fuente: "CAPITULO 1- IE 2024.pdf, pp. 13-17; CAPÍTULO 2 IE - 2025.pdf, pp. 26-27"
relacionados: { ejemplos: [ej-2-2], tareas: [tarea-2], modulo: viga-diseno }
---

## Idea clave

:::clave
Con el momento último $M_u$ se fija el tamaño de la viga (predimensionado), luego el acero a flexión $A_s$ y finalmente se revisa el corte y las deflexiones. En clase se usan fórmulas simplificadas con $\phi = 0.90$, $j = 0.90$ y un índice de refuerzo $w = 0.18$.
:::

## 3. Predimensionar a flexión (p. 13-14)

$$M_u = \phi M_n = \phi\, b_w d^2 f'_c\, w(1-0.59w) \qquad (1.2)$$

con $w = \rho\,f_y/f'_c$, $\rho = A_s/(b_w d)$, $\phi = 0.90$ (ACI 318-19 tabla 21.2.1). Con $w = 0.18$:

$$b_w d^2 = \frac{M_u}{0.145\,f'_c} = \frac{M_u}{K_u} \qquad (1.3)$$

$M_u$ en kg·cm. Valores de $K_u$ (p. 14):

| f'c (kg/cm²) | 210 | 250 | 280 | 320 | 350 |
|---|---|---|---|---|---|
| Ku (kg/cm²) | 30.45 | 36.25 | 40.60 | 46.40 | 50.75 |

## Acero a flexión (p. 14)

$$A_s = \frac{M_u}{\phi\, j\, d\, f_y} \qquad (1.4)$$

Con $\phi = j = 0.90$ y $f_y = 4200$ kg/cm²: $\;A_s = \dfrac{M_u}{3400\,d}$ ($M_u$ en kg·cm, $d$ en cm).

- Peralte efectivo: $d = h - r - e - l$ (recubrimiento, estribo y término de la varilla longitudinal). En el Ej. 2.2: $60 - 4 - 1 - 1 = 54$ cm.
- Acero mínimo: $A_{s,min} = \max\!\left(\dfrac{0.8\sqrt{f'_c}}{f_y},\ \dfrac{14}{f_y}\right) b_w d$ (ACI 318-19 sec. 9.6.1.2, en kg/cm²); el profesor usa $0.0033\,b_w d$ en el Ej. 2.2.
- Cuantía máxima de clase: $\rho \le 0.75\rho_b$, con $\rho_b = \dfrac{0.85\beta_1 f'_c}{f_y}\cdot\dfrac{6120}{6120+f_y}$ (en kg/cm²; la versión en psi usa 87 000).
- Número de varillas: $n = A_s/A_b$ redondeado hacia arriba.

Áreas de varillas comerciales (Cap. 2 p. 27):

| φ (mm) | 8 | 10 | 12 | 14 | 16 | 18 | 20 | 22 | 25 | 28 | 32 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Ab (cm²) | 0.50 | 0.785 | 1.13 | 1.54 | 2.01 | 2.54 | 3.14 | 3.80 | 4.90 | 6.15 | 8.04 |

## 4. Revisar el corte (p. 14)

$$\phi V_n \ge V_u \ \ (1.5a)\qquad \phi(V_c + V_s) \ge V_u \ \ (1.5b)$$

$$V_s = \frac{V_u}{\phi} - V_c < 2.2\sqrt{f'_c}\,b_w d \ \ (1.6)\qquad V_c = 0.53\sqrt{f'_c}\,b_w d \ \ (1.7)\qquad A_v = \frac{V_s\,s}{f_y\,d} \ \ (1.8)$$

- $\phi = 0.75$ para corte (ACI 318-19 tabla 21.2.1).
- Ec. (1.7): ACI 22.5.5.1. Ec. (1.8): ACI 22.5.8.5.3. Límite de (1.6): ACI 22.5.1.2.
- Si $V_s$ supera el límite, hay que **agrandar la sección**, no poner más estribos.

## 5. Revisar deflexiones (p. 15-17)

$$\Delta_{max} = c\,\frac{qL^4}{EI}\ \text{(carga distribuida)}\qquad \Delta_{max} = d\,\frac{PL^3}{EI}\ \text{(carga puntual)}$$

- $c$ y $d$ dependen de los apoyos y de dónde está la carga.
- El hormigón tiene **flujo plástico (creep)**: la deflexión crece con el tiempo. La deflexión diferida se obtiene multiplicando la inmediata por el factor $\lambda_\Delta$ (ACI 318-19 sec. 24.2.4).
- Las deflexiones admisibles están en el **capítulo 24** del ACI 318-19.

## Lo que más se confunde

:::confusion
- **Unidades de Mu**: en (1.3) y en $A_s = M_u/3400d$ el momento va en **kg·cm** (t·m × 10⁵).
- **3400 sale de 0.9 × 0.9 × 4200 = 3402**; solo vale para fy = 4200 kg/cm².
- **Vs tiene tope**: con $V_s > 2.2\sqrt{f'_c}b_wd$ no sirve aumentar estribos.
- **φ cambia**: 0.90 flexión, 0.75 corte.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Viga: sección, cortes de varillas y estribos

:::figura viga-diseno
{}
:::
