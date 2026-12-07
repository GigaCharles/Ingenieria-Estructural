---
id: cap5-predimensionamiento
capitulo: 5
parcial: 2
orden: 4
titulo: Predimensionamiento de columnas por área tributaria
fuente: "CAPITULO 5 Parte 1 IE 2024.pdf, pp. 25-27"
relacionados: { ejemplos: [ej-5-3], tareas: [tarea-8], modulo: predimensionamiento }
---

## Idea clave

:::clave
Antes de analizar el edificio se necesita un tamaño inicial de columna. Se suma la carga que baja por la columna desde todos los pisos (área tributaria × carga por m²) y se divide para una fracción de f'c: $A_c = P/(\alpha\,f'_c)$ (5.26).
:::

## Pasos

1. **Área tributaria** $A_i$: mitad de los vanos a cada lado. Columna C2 del Ej. 5.3: 6.5 m × 4.5 m = 29.25 m².
2. **Reducción de carga viva** (ASCE 7-16, 4.7.2), solo en pisos, no en la cubierta:

$$L = L_o\left(0.25 + \frac{4.57}{\sqrt{K_{LL}\,A_T}}\right)\quad \text{si } K_{LL}A_T > 37.16\ \text{m}^2$$

   - Columna interior: $K_{LL} = 4$. Ej. 5.3: $K_{LL}A_T = 117$ m² → L = 0.17 t/m² (reducción de 32 %).
3. **Carga de servicio** que baja por la columna:

$$P = (w_D + w_L)_{cubierta}\,A_i + \sum_{pisos}(w_D + L)\,A_i$$

4. **Área de columna** con α según la posición:

| Columna | α |
|---|---|
| Esquinera | 0.17 |
| Exterior (de borde) | 0.20 |
| Interior | 0.25 |
| Promedio usado en clase | 0.21 |

5. Se fija b y se despeja h; se redondea a múltiplos de 5 o 10 cm.

Ej. 5.3: $A_c = 133.09/(0.21 \times 0.28) = 2264$ cm² → con b = 40 cm, h = 56.6 cm → **40 × 60 cm**.

## Otra forma de reducir la carga viva (CEC 2001)

| Pisos sobre la columna | 1 | 2 | 3 | 4 | 5 a 10 | más de 10 |
|---|---|---|---|---|---|---|
| Reducción | 0 % | 10 % | 20 % | 30 % | 40 % | 50 % |

## Lo que más se confunde

:::confusion
- **f'c en t/cm².** 280 kg/cm² = 0.28 t/cm². Si se deja en kg/cm² el área sale mil veces menor.
- **La cubierta no se reduce** y suele tener otra carga viva (0.07 t/m² en el Ej. 5.3).
- **P se calcula con cargas de servicio** (sin mayorar), como en el Ej. 5.3.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Área tributaria y sección de la columna

:::figura predimensionamiento
{}
:::
