---
id: cap1-viga-continua
capitulo: 1
parcial: 1
orden: 2
titulo: Viga continua: cargas y coeficientes ACI
fuente: "CAPITULO 1- IE 2024.pdf, pp. 8-12"
relacionados: { tareas: [tarea-2], modulo: viga-continua }
---

## Idea clave

:::clave
Una viga secundaria se apoya en las vigas principales y recibe la carga de una franja de losa de ancho **s**. Primero se calcula la carga por metro, $q_u$; luego los momentos y cortantes, ya sea con un método exacto (Cross, rigidez) o con los **coeficientes del ACI**, que son rápidos pero solo valen si se cumplen sus condiciones.
:::

## 1. Carga sobre la viga (p. 9-10)

$$q_u = w_u \cdot s \cdot f \qquad (1.1)$$

- $s$: ancho de influencia (franja de losa que carga la viga).
- $f$: factor por peso propio de la viga; se recomienda **f = 1.05** y se verifica cuando ya se conocen las dimensiones.
- $w_u = 1.2\,w_D + 1.6\,w_L$ (carga última por m²).

Carga muerta de la losa nervada (alivianamientos de 0.8 m en cada metro, nervios de 0.2 m, loseta de 5 cm):

| Componente | Valor (t/m²) |
|---|---|
| Loseta de compresión: 2.40 × 0.05 | 0.12 |
| Nervios: 2.40 · hc · 0.2 | 0.48 hc |
| Cajonetas (bloques): 0.80 · hc · 0.8 | 0.64 hc |
| Baldosas | 0.10 |
| Paredes | 0.20 |
| Enlucido, ductos, etc. | 0.04 |
| **Total** | **wD = 0.46 + 1.12 hc** |

Carga viva (ASCE 7-22 tabla 4.3-1; NEC-SE-CG tabla 9): oficinas 0.25 t/m²; residencias multifamiliares 0.20 t/m².

| h (hc) [m] | wD [t/m²] | wu oficinas | wu multifamiliar |
|---|---|---|---|
| 0.20 (0.15) | 0.63 | 1.16 (1.20) | 1.08 (1.10) |
| 0.25 (0.20) | 0.68 | 1.22 (1.25) | 1.14 (1.20) |
| 0.30 (0.25) | 0.74 | 1.29 (1.30) | 1.21 (1.25) |

Entre paréntesis, el valor redondeado que se usa en diseño. Notas del profesor (p. 10):
- No incluye el peso de vigas y columnas (≈ 0.20 a 0.50 t/m²).
- Peralte mínimo de vigas o losas en una dirección con un extremo continuo: $h_{min} = l/18.5$ (l centro a centro).
- Para predimensionar cimentaciones, usar ≈ 1.00 t/m² sin mayorar.

:::esquema viga-coeficientes
:::

## 2. Fuerzas internas (p. 11-12)

- **Métodos exactos**: rigidez, flexibilidad, **Cross**, pendiente-deflexión, tres momentos, viga conjugada.
- **Aproximados**: **coeficientes del ACI**, puntos de inflexión, voladizo, portal, ábacos.

### Condiciones para usar los coeficientes (ACI 318-19 sec. 6.5.1)

- a) 2 o más vanos.
- b) Vanos parecidos: el mayor de dos vanos adyacentes no excede al menor en más de 20 %.
- c) Carga uniformemente distribuida.
- d) $L \le 3D$ (cargas sin mayorar).
- e) Elementos prismáticos.

### Coeficientes para la viga de 2 vanos del profesor (p. 12)

$$M_{u,A} = -\frac{q_u l_{n1}^2}{24}\qquad M_{u,B} = -\frac{q_u \bar l_n^2}{9},\ \ \bar l_n = \frac{l_{n1}+l_{n2}}{2}\qquad M_{u,D} = +\frac{q_u l_{n1}^2}{14}$$

$$V_{u,A} = \frac{q_u l_{n1}}{2}\qquad V_{u,B} = 1.15\,\frac{q_u \bar l_n}{2}$$

- $M_{u,B}$ (apoyo interior) **controla la flexión**; $V_{u,B}$ **controla el corte**.
- El coeficiente exterior 1/24 corresponde a un apoyo que es una viga de borde (ACI tabla 6.5.2); si es columna, 1/16.

## Método de Cross (resumen)

1. Rigidez de cada tramo $k = 4EI/L$ (o $3EI/L$ si el otro extremo está articulado).
2. Factores de distribución en cada nudo: $FD = k/\sum k$.
3. Momentos de empotramiento: $qL^2/12$ (ambos extremos fijos) o $qL^2/8$ (un extremo articulado).
4. Equilibrar nudos, transmitir la mitad al otro extremo, repetir hasta que el desbalance sea despreciable.

## Lo que más se confunde

:::confusion
- **ln es la luz libre** (cara a cara de apoyos); en el apoyo interior se usa el **promedio** de las luces adyacentes.
- **Los coeficientes no son para cualquier viga**: revisa a)-e) antes de usarlos; si una falla, usa Cross o SAP2000.
- **f = 1.05 es una estimación** del peso propio; se comprueba después.
- **Corte 1.15** solo en la cara exterior del **primer** apoyo interior.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Viga continua con los datos de clase

:::figura viga-continua
{}
:::
