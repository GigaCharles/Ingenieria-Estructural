---
id: cap3-espectro-respuesta
capitulo: 3
parcial: 1
orden: 4
titulo: Espectro de respuesta de un registro
fuente: "CAPITULO 3 - IE 2024.pdf, pp. 7-10; Tarea 5"
relacionados: { tareas: [tarea-5], modulo: respuesta }
---

## Idea clave

:::clave
Se toma un **acelerograma** (aceleración del suelo vs. tiempo) y se "sacude" con él a muchos osciladores de 1 GDL, cada uno con un período T distinto y el mismo amortiguamiento β. La **máxima** respuesta de cada uno da un punto; la curva $S_a$ vs. T es el **espectro de respuesta** de ese sismo.
:::

## Cómo se construye (p. 7)

1. Elegir β (5 % para hormigón) y una lista de períodos T.
2. Para cada T, resolver la ecuación del oscilador ante el registro:
$$\ddot u + 2\beta\omega_n\dot u + \omega_n^2 u = -\ddot u_g(t)$$
3. Guardar el desplazamiento máximo $S_d = \max|u|$.
4. Calcular $S_a = \omega_n^2 S_d$ y $S_v = \omega_n S_d$ (3.7, 3.8).
5. Graficar $S_a$ vs. T (y $S_d$ vs. T).

En clase se usa el programa **PRISM** (diapositivas del tutorial). La calculadora de esta página usa el método de **Newmark de aceleración promedio**, el mismo que suelen usar estos programas.

## Qué se lee en el espectro

- La **PGA** (aceleración máxima del suelo) es el valor de $S_a$ cuando T → 0 (estructura infinitamente rígida).
- El pico de $S_a$ aparece en los períodos donde el registro tiene más energía.
- En suelos **menos competentes** (blandos) las aceleraciones espectrales suben en un rango amplio de períodos (fig. 3.8, Seed et al.).
- $S_d$ crece con T: los edificios flexibles se **desplazan** más aunque se aceleren menos.

## Tarea 5 (Pedernales 2016)

Con los registros N-S y E-O de **Pedernales (APED)** y **Guayaquil (AGYE)**:
- Según la resolución de Carlos (archivo de resultados de la Tarea 5), APED tuvo PGA de ≈ 0.83 g (N-S) y ≈ 1.41 g (E-O); AGYE, ≈ 0.02 g.
- La estación APED está junto al epicentro; Guayaquil está mucho más lejos, y por eso sus valores son decenas de veces menores.

## Lo que más se confunde

:::confusion
- **Espectro de respuesta ≠ espectro de diseño**: el de respuesta es de **un** sismo (con picos); el de diseño (cap. 4) es una curva suavizada de la norma que cubre muchos sismos.
- **Unidades del registro**: los archivos pueden venir en cm/s², en g o en m/s². Hay que convertir antes de comparar.
- **T = 0 → Sa = PGA**, no cero.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Espectro de respuesta de una señal de práctica

:::figura respuesta
{}
:::
