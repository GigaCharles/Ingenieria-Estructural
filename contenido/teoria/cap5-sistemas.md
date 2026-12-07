---
id: cap5-sistemas
capitulo: 5
parcial: 2
orden: 1
titulo: Sistemas estructurales y factores R, Ω0 y Cd
fuente: "CAPITULO 5 Parte 1 IE 2024.pdf, pp. 2-10"
relacionados: { ejemplos: [ej-5-3], tareas: [tarea-8], modulo: cortante }
---

## Idea clave

:::clave
Cada sistema estructural (pórticos, muros, duales, mampostería) tiene tres números que describen cómo se comporta en el sismo: **R** reduce la fuerza elástica, **Ω0** amplifica la fuerza para elementos que no deben fallar, y **Cd** amplifica los desplazamientos elásticos para obtener los reales.
:::

| Factor | Qué hace | Dónde se usa |
|---|---|---|
| R | Reduce la fuerza sísmica elástica | Cortante basal: $C_s = S_a/(R/I_e)$ |
| Ω0 | Sobrerresistencia: $\Omega_0 = V_{máx}/V_{dis}$ (5.1) | Elementos que deben quedar elásticos |
| Cd | Amplifica desplazamientos (ASCE) | $\delta_{xi} = C_d\,\delta_{xe}/I_e$ (5.2) |

## Valores de clase (ASCE 7-16, Tabla 12.2-1)

| Sistema | Código | R | Ω0 | Cd |
|---|---|---|---|---|
| Pórticos especiales de hormigón armado resistentes a momento | C5 | 8 | 3 | 5½ |
| Pórticos intermedios de hormigón armado | C6 | 5 | 3 | 4½ |
| Pórticos ordinarios de hormigón armado | C7 | 3 | 3 | 2½ |
| Muros especiales de mampostería reforzada (muros de carga) | A7 | 5 | 2½ | 3½ |
| Muros especiales de mampostería reforzada (sistema dual) | D10 | 5½ | — | — |

Fuente: Cap. 5 Parte 1, pp. 2-7.

## Valores de clase (NEC-SE-DS, Tablas 15 y 16)

**Sistemas dúctiles (Tabla 15)**

| Sistema | R |
|---|---|
| Dual con vigas descolgadas | 8 |
| Dual con vigas banda | 7 |
| Pórticos especiales de hormigón armado con vigas descolgadas | 8 |
| Pórticos de acero | 8 |
| Muros estructurales dúctiles de hormigón armado | 5 |
| Pórticos especiales con vigas banda | 5 |

**Sistemas de ductilidad limitada (Tabla 16)**

| Sistema | R |
|---|---|
| Hormigón armado con secciones menores, hasta 2 pisos | 3 |
| Hormigón armado con malla electrosoldada | 2.5 |
| Acero doblado en frío | 2.5 |
| Mampostería no reforzada | 1 |
| Mampostería reforzada | 3 |
| Mampostería confinada | 3 |
| Muros de hormigón armado, hasta 4 pisos | 3 |

Fuente: Cap. 5 Parte 1, pp. 8-10.

## Lo que más se confunde

:::confusion
- **R no es un factor de seguridad.** Es una reducción que solo es válida si la estructura tiene la ductilidad y el detallado del sistema elegido.
- **La NEC no da Cd.** En la NEC la deriva inelástica se obtiene con $0.75\,R\,\delta_{xe}$; en el ASCE con $C_d\,\delta_{xe}/I_e$.
- **Cada dirección puede tener su propio R.** En el Ej. 5.3 la dirección X tiene pórticos especiales (R = 8) y la Y tiene muros de mampostería (R = 5).
- **Vigas banda bajan el R** en la NEC (dual 8 → 7; pórtico especial 8 → 5).
:::
