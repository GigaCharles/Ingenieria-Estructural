---
id: cap5-distribucion-horizontal
capitulo: 5
parcial: 2
orden: 6
titulo: Distribución horizontal del cortante y torsión
fuente: "CAPITULO 5 Parte 3 IE 2024.pdf, pp. 40-52 (numeración del capítulo)"
relacionados: { ejemplos: [ej-5-5] }
---

## Idea clave

:::clave
El cortante de un piso se reparte entre los pórticos (o muros) **según su rigidez**. Si el centro de masas (CM) no coincide con el centro de rigidez (CR), aparece un momento torsor que **suma** cortante a unos pórticos y **resta** a otros.
:::

## Paso 1: reparto directo

$$V'_{ix} = \frac{K_{ix}}{\sum K_{ix}}\,V_x\quad(5.29)$$

## Paso 2: centro de rigidez

$$X_T = \frac{\sum K_{iy}\,x_i}{\sum K_{iy}},\qquad Y_T = \frac{\sum K_{ix}\,y_i}{\sum K_{ix}}\quad(5.30)$$

## Paso 3: torsión

- Excentricidad de diseño, incluida la accidental: $e_d = e + 0.05\,L$ (o $0.05\,B$) (5.34).
- Momento torsor: $M_t = V\,e$ (5.31).
- Momento polar de rigidez: $I_p = \sum K_{iy}\,x_{it}^2 + \sum K_{ix}\,y_{it}^2$.
- Cortante por torsión: $V''_{ix} = \dfrac{K_{ix}\,y_{it}}{I_p}\,V_x\,e_y$ (5.32).
- Cortante final: $V_{ix} = V'_{ix} + V''_{ix}$, más el efecto de la dirección perpendicular (5.35).

## Rigidez de un pórtico: fórmula de Wilbur

Para un piso intermedio n:

$$R_n = \frac{48E}{h_n\left(\dfrac{4h_n}{\sum K_{cn}} + \dfrac{h_m + h_n}{\sum K_{lm}} + \dfrac{h_n + h_o}{\sum K_{ln}}\right)}$$

- $K = I/L$ de columnas (c) y vigas (l); m = piso de abajo, o = piso de arriba.
- Hay versiones para primer piso empotrado (1.5), articulado (1.6) y segundo piso (1.7, 1.8).

## Ej. 5.5 (resumen, piso 4)

- CM = (9.5; 6.5) m; CR = (9.5; 5.56) m.
- Los muros de mampostería de los ejes A y D (1.5E) son mucho más rígidos que los pórticos B y C (0.17E): se llevan casi todo el cortante en Y.
- $e_{y,d} = 1.59$ m → $M_{tx} = 57.3 \times 1.59 = 91.1$ t·m.

## Lo que más se confunde

:::confusion
- **La excentricidad accidental siempre se suma**, aunque el edificio sea simétrico.
- **x e y se miden desde el CR** al calcular Ip y la torsión, no desde el origen.
- **Rigidez no es resistencia:** un muro rígido atrae fuerza aunque no esté diseñado para ella.
:::
