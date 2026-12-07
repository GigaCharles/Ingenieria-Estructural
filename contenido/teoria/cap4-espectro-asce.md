---
id: cap4-espectro-asce
capitulo: 4
parcial: 1
orden: 2
titulo: Espectro elástico de diseño ASCE 7-16
fuente: "CAPITULO 4 - IE 2024.pdf, pp. 2-15"
relacionados: { ejemplos: [], tareas: [tarea-6], modulo: espectros }
---

## Idea clave

:::clave
El ASCE parte de dos aceleraciones espectrales en roca del sismo máximo considerado (MCE): **Ss** (0.2 s) y **S1** (1 s). Las ajusta por el suelo (Fa, Fv) y toma **2/3** para obtener el sismo de diseño.
:::

- Aceleración en roca < aceleración en la superficie del terreno < aceleración en la estructura.
- Ecuador no está en los mapas de la USGS. Si no hay dato, el capítulo indica usar los valores determinísticos **Ss = 1.5 g y S1 = 0.6 g** (Fig. 21.2-1).

## Los 5 pasos

1. **Ss y S1** (mapas del Cap. 22 o valores por defecto).
2. **Clase de sitio** (Tabla 20.3-1), **Fa** (Tabla 11.4-1, con Ss) y **Fv** (Tabla 11.4-2, con S1). Interpolar entre columnas.
3. **Parámetros ajustados:** $S_{MS} = F_a S_S$ y $S_{M1} = F_v S_1$ (4.1a, 4.1b).
4. **Parámetros de diseño:** $S_{DS} = \tfrac{2}{3}S_{MS}$ y $S_{D1} = \tfrac{2}{3}S_{M1}$ (4.2a, 4.2b).
5. **Espectro** por regiones.

## Esquema

:::esquema espectro-asce
:::

## Fórmulas

$$T_S = \frac{S_{D1}}{S_{DS}}\quad(4.5)\qquad T_0 = 0.2\,T_S\quad(4.3)$$

| Región | Rango | Sa |
|---|---|---|
| 1 | $T \le T_0$ | $S_{DS}\left(0.4+0.6\dfrac{T}{T_0}\right)$ (4.4) |
| 2 | $T_0 < T \le T_S$ | $S_{DS}$ (4.6) |
| 3 | $T_S < T \le T_L$ | $S_{D1}/T$ (4.7) |
| 4 | $T > T_L$ | $S_{D1}\,T_L/T^2$ (4.8) |

- En Ecuador TL suele ser mayor a 4 s y no hay mapa: los espectros se construyen hasta 4 s sin la región 4.

## Importancia y categoría de diseño

- **Ie** (Tabla 1.5-2): riesgo I o II, 1.0; riesgo III, 1.25; riesgo IV (esenciales), 1.5.
- **CDS** (Tablas 11.6-1 y 11.6-2): se busca con SDS y con SD1; se adopta la más severa.
- Si S1 ≥ 0.75 g: CDS E (riesgo I a III) o F (riesgo IV). Una CDS E o F no se construye sobre una falla activa que pueda romper la superficie.

## Lo que más se confunde

:::confusion
- **Ss y S1 no son Z.** Son ordenadas espectrales del MCE, no la aceleración máxima del suelo.
- **El 2/3** convierte el MCE en sismo de diseño. No se aplica a Fa ni a Fv.
- **En T = 0 el ASCE da 0.4·SDS**; la NEC da Z·Fa (la meseta dividida para η).
- **ASCE 7-16 frente a 7-10:** cambió la Tabla de Fv. En el Ej. 4.1 (sitio D, S1 = 0.4): Fv = 1.9 con 7-16 y 1.6 con 7-10.
- **Sitio E con Ss ≥ 1.0** y **sitio E con S1 > 0.1**: la tabla remite a la Sección 11.4.8. No inventar el valor.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Espectro elástico ASCE 7-16

:::figura espectros
{ "norma": "asce", "objetivo": "espectro" }
:::
