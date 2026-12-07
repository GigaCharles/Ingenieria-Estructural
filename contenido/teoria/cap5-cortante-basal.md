---
id: cap5-cortante-basal
capitulo: 5
parcial: 2
orden: 2
titulo: Cortante basal estático (NEC-2015 y ASCE 7-16)
fuente: "CAPITULO 5 Parte 1 IE 2024.pdf, pp. 11-21"
relacionados: { ejemplos: [ej-5-1, ej-5-2, ej-5-3], tareas: [tarea-8], modulo: cortante }
---

## Idea clave

:::clave
El cortante basal es la fuerza lateral total que el sismo aplica en la base del edificio: **V = Cs · W** (5.3). Para calcularlo se necesitan tres cosas: el **período T**, el **peso sísmico W** y el **coeficiente sísmico Cs** que sale del espectro dividido para R.
:::

Orden de cálculo:

1. Período aproximado T (fórmula según el sistema).
2. Peso sísmico W (carga muerta + parte de la viva solo en bodegas).
3. Ordenada espectral Sa en T (Capítulo 4).
4. Cs con R, I y, en el ASCE, sus límites.
5. V = Cs · W.

## Período aproximado

**ASCE 7-16 (12.8.2.1).** $T_a = C_t\,h_n^{\,x}$ (5.10), con $h_n$ en **pies**.

| Sistema | Ct (pies) | Ct (metros) | x |
|---|---|---|---|
| Pórticos de acero resistentes a momento (PARM) | 0.028 | 0.0724 | 0.8 |
| Pórticos de hormigón resistentes a momento (PCRM) | 0.016 | 0.0466 | 0.9 |
| Pórticos de acero arriostrados (PAAE / PAARP) | 0.03 | 0.0731 | 0.75 |
| Otros sistemas | 0.02 | 0.0488 | 0.75 |

- Alternativa para pórticos (PARM o PCRM), hasta 12 pisos y altura de piso ≥ 3 m: $T_a = 0.1\,N$ (5.12).
- En los ejemplos de clase el profesor **promedia** los dos valores de Ta.
- Con análisis modal, el período no puede pasar de $C_u\,T_a$ (5.9).

| SD1 | ≥ 0.4 | 0.3 | 0.2 | 0.15 | ≤ 0.1 |
|---|---|---|---|---|---|
| Cu | 1.4 | 1.4 | 1.5 | 1.6 | 1.7 |

**NEC-2015 (NEC-SE-DS 6.3.3).** $T = C_t\,h_n^{\,\alpha}$ (5.17), con $h_n$ en **metros**.

| Sistema | Ct | α |
|---|---|---|
| Pórticos de acero sin arriostramiento | 0.072 | 0.8 |
| Pórticos de acero con arriostramiento | 0.073 | 0.75 |
| Pórticos de hormigón armado sin muros ni diagonales | 0.055 | 0.9 |
| Pórticos de hormigón armado con muros o mampostería | 0.055 | 0.75 |

- La NEC 2011 usaba Ct = 0.047 y 0.049 (Cap. 5 Parte 1, p. 19).
- Método 2 (con los desplazamientos de un análisis): $T = 2\pi\sqrt{\sum w_i\delta_i^2/(g\sum f_i\delta_i)}$ (5.19), sin pasar de 1.3 veces el método 1.

## Peso sísmico W

$$W = \sum (w_D + w_{PP} + 0.25\,w_L)\,A_i \quad (5.15,\ 5.20)$$

- El 25 % de la carga viva se suma **solo en bodegas o almacenamiento**. En oficinas y viviendas W es solo carga muerta.
- La NEC 2011 usaba 50 % de la viva en bodegas.

## Coeficiente sísmico Cs

**NEC-2015 (6.3.2):** $C_s = \dfrac{I\,S_a(T)}{R\,\phi_P\,\phi_E}$ (5.16). En clase se usa φP = φE = 1 (estructura regular).

**ASCE 7-16 (12.8.1.1):**

$$C_s = \frac{S_{DS}}{R/I_e}\quad(5.4)$$

- Límite superior: $C_s \le \dfrac{S_{D1}}{T\,(R/I_e)}$ si T ≤ TL (5.5); $C_s \le \dfrac{S_{D1}\,T_L}{T^2(R/I_e)}$ si T > TL (5.6).
- Límite inferior: $C_s \ge 0.044\,S_{DS}\,I_e \ge 0.01$ (5.7); si S1 ≥ 0.6g, además $C_s \ge \dfrac{0.5\,S_1}{R/I_e}$ (5.8).

## Lo que más se confunde

:::confusion
- **Pies o metros.** Las Ct del ASCE en pies (0.016) piden hn en pies; 13 m = 42.64 ft. Las de la NEC (0.055) piden metros.
- **En el ASCE se parte de SDS, no de Sa(T).** El límite superior es el que introduce el período.
- **La NEC no tiene Cs mínimo como el ASCE.** No lo inventes al resolver con NEC.
- **W no lleva la carga viva de oficinas.** Solo un 25 % en bodegas.
- **Con muros o mampostería cambia el exponente** (0.9 → 0.75 en la NEC).
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Edificio del Ej. 5.3: pesos y cortante basal

:::figura cortante
{ "objetivo": "cortante" }
:::
