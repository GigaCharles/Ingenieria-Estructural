---
id: cap2-envolvente
capitulo: 2
parcial: 1
orden: 3
titulo: Envolvente de momentos en vigas
fuente: "CAPÍTULO 2 IE - 2025.pdf, pp. 16-27"
relacionados: { ejemplos: [ej-2-1, ej-2-2], tareas: [tarea-3], modulo: envolvente }
---

## Idea clave

:::clave
La **envolvente de momentos** es la gráfica M vs. longitud de la viga que muestra, en cada punto, el **máximo momento negativo** y el **máximo momento positivo** entre todas las combinaciones de carga. Con ella se diseña el acero superior e inferior de la viga.
:::

## Pasos (sec. 2.6.2)

Con un modelo del pórtico en SAP2000 o ETABS:

1. Obtener los diagramas de momento de la viga para cada estado: **D**, **L+**, **L−**, **E→** y **E←**.
2. Combinar según el código (sec. 2.4) y dibujar todas las combinaciones en un mismo gráfico M vs. L.
3. Leer los máximos negativos (apoyos) y los máximos positivos (centro del vano).

## Alternancia de carga viva

- **L+**: carga viva en el vano analizado y en vanos alternos → máximo momento **positivo** en ese vano.
- **L−**: carga viva en los dos vanos adyacentes al apoyo → máximo momento **negativo** en ese apoyo.

## Ej. 2.1 (CEC 2001): pórtico con $q_D = 2$ t/m, $q_L = 0.75$ t/m, E = 7.0 t

Combinaciones graficadas para el tramo 1:
- 1.4D + 1.7L+ y 1.4D + 1.7L−
- 0.75(1.4D + 1.7L− + 1.87E→) y 0.75(1.4D + 1.7L− + 1.87E←)
- 0.9D + 1.43E→ y 0.9D + 1.43E←

Resultado leído de la envolvente (Ej. 2.2): $M_u^- = -18.6$ t·m y $M_u^+ = 10$ t·m (redondeados).

## Detallamiento (p. 17-18)

- El acero se corta donde ya no se necesita, más su longitud de anclaje (fig. 2.2, Harmsen).
- En vigas con $h > 90$ cm se coloca **refuerzo de piel** en las caras laterales (ACI 318-19 sec. 9.7.2.3).

## Lo que más se confunde

:::confusion
- **La envolvente no es una combinación**: es el borde exterior de todas.
- **El sismo cambia de signo**: E→ aumenta el negativo en un apoyo y lo reduce en el otro. Por eso se usan los dos sentidos.
- **0.9D ± E** puede dar momento **positivo en el apoyo** (inversión); esa es la razón de incluirla.
- **Los valores de la envolvente dependen del modelo**: apoyos, inercias agrietadas y peso propio cambian los números. Usa los de tu modelo de SAP2000.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Pórtico del Ej. 2.1 y envolvente aproximada

:::figura envolvente
{ "origen": "portico" }
:::
