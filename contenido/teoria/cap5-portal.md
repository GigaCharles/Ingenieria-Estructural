---
id: cap5-portal
capitulo: 5
parcial: 2
orden: 5
titulo: Método del portal
fuente: "CAPITULO 5 Parte 3 IE 2024.pdf, pp. 31-39 (numeración del capítulo)"
relacionados: { ejemplos: [ej-5-4], modulo: portal }
---

## Idea clave

:::clave
El método del portal es un análisis aproximado de un pórtico ante fuerzas laterales. Supone dónde están los puntos de inflexión y cómo se reparte el cortante entre columnas; con eso el pórtico se vuelve **estáticamente determinado** y se resuelve solo con equilibrio.
:::

## Hipótesis

1. Una columna **interior** toma el **doble** de cortante que una **exterior**.
2. Hay un punto de inflexión (momento cero) a **media altura de cada columna** y a **media luz de cada viga**.
3. El cortante de un piso es la suma de las fuerzas laterales de ese piso y de los de arriba.

Límites: hasta unos 25 pisos y pórticos regulares (vanos y alturas parecidos).

:::esquema portal
:::

## Fórmulas

Con n vanos hay $n+1$ columnas: 2 exteriores (V) y $n-1$ interiores (2V):

$$V_{ext} = \frac{V_{piso}}{2n},\qquad V_{int} = \frac{V_{piso}}{n}$$

$$M_c = V_c\,\frac{h}{2}\quad(5.27)\qquad\qquad M_v = V_v\,\frac{l}{2}\quad(5.28)$$

- El cortante de la viga $V_v$ sale del equilibrio del nudo (subestructuras cortadas en los puntos de inflexión).
- El momento en la cara de la columna se obtiene por proporción: $M_{cara} = M_v \cdot \dfrac{l_n/2}{l/2}$.

## Ej. 5.4 (resumen)

- Pórtico del eje 2 del Ej. 5.3, 3 vanos (6, 7, 6 m) → 6 "partes" de cortante.
- Piso 5: F = 7.2 t → $V_{ext} = 7.2/6 = 1.2$ t. Piso 4: (7.2 + 7.2)/6 = 2.4 t.
- Momento sísmico en la viga: $1.8 \times 6/2 = 5.40$ t·m; en la cara: $5.40 \times 2.8/3 = 5.00$ t·m.
- Se combina con D y L: $M_u = (1.2 + 0.2S_{DS})D + \rho Q_E + 0.5L = 23.27$ t·m (controla).

## Lo que más se confunde

:::confusion
- **"Doble" es para las interiores.** Las exteriores toman la mitad, porque solo tienen viga a un lado.
- **Se usa el cortante del piso, no la fuerza del piso.** En el piso 4 se reparte F5 + F4.
- **El momento de la viga se lleva a la cara** de la columna antes de diseñar.
- **Es aproximado**: sirve para predimensionar y comprobar órdenes de magnitud, no reemplaza al análisis en SAP2000.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Pórtico del Ej. 5.4 por el método del portal

:::figura portal
{}
:::
