---
id: losas-nervadas
capitulo: losas
parcial: 2
orden: 1
titulo: Losas nervadas en una y dos direcciones
fuente: "Tarea # 7.pdf (enunciado) y material de apoyo de la Tarea 7, «Cargas de gravedad» (coeficientes ACI y Método 2)"
relacionados: { tareas: [tarea-7], modulo: losas }
---

## Idea clave

:::clave
Una losa nervada es una losa delgada (loseta) apoyada en **nervios** (pequeñas vigas T) separados unos 50 cm; los huecos se rellenan con bloques livianos. Pesa menos que una losa maciza del mismo peralte. Si la relación de lados es grande trabaja en **una dirección**; si es cercana a 1, en **dos direcciones**.
:::

:::esquema losa-nervada
:::

- Una dirección: los nervios van en la dirección corta y se analizan como **viga continua** con los coeficientes del ACI.
- Dos direcciones: se usa el **Método 2** (coeficientes de momento por tipo de borde, $M = C\,w\,S^2$).

## Una dirección: coeficientes del ACI

Condiciones para usarlos (ACI 318-19, 6.5.1):

- Dos o más vanos.
- Luces adyacentes que no difieren en más de 20 %.
- Cargas uniformemente distribuidas.
- Carga viva no mayor que 3 veces la muerta.
- Elementos prismáticos.

$$M_u = C_m\,w_u\,l_n^2,\qquad V_u = C_v\,\frac{w_u\,l_n}{2}$$

| Ubicación | Coeficiente |
|---|---|
| Negativo en apoyo exterior (apoyo es viga) | 1/24 |
| Positivo en vano extremo (extremo discontinuo integral con el apoyo) | 1/14 |
| Negativo en cara exterior del primer apoyo interior (más de 2 vanos) | 1/10 |
| Positivo en vanos interiores | 1/16 |
| Negativo en las demás caras de apoyos interiores | 1/11 |
| Cortante en el primer apoyo interior | 1.15 |
| Cortante en los demás apoyos | 1.0 |

## Dos direcciones: Método 2

$$M = C\,w\,S^2\quad(2.12)$$

- S = luz corta; $m = S/L$.
- C sale de la tabla según el **caso de bordes** (1 = todos continuos … 5 = todos discontinuos) y m.
- **Franja de columna:** 2/3 del momento de la franja central.
- Si en un apoyo el momento negativo menor es menos del 80 % del mayor, se reparten 2/3 de la diferencia según las rigideces.
- Carga que pasa a las vigas: lado corto $\dfrac{wS}{3}$ (2.13); lado largo $\dfrac{wS}{3}\cdot\dfrac{3-m^2}{2}$ (2.14).

## Pasos de diseño (como en la Tarea 7)

1. Espesor mínimo h (una dirección: $l/18.5$ en vano extremo; dos direcciones: ACI 8.3.1.2).
2. Peso propio de la losa nervada (loseta + nervios + bloques) y cargas muertas adicionales.
3. Carga mayorada $w_u = 1.2\,D + 1.6\,L$ y carga por nervio.
4. Momentos con coeficientes (o Método 2).
5. Acero de cada nervio y acero mínimo; acero de temperatura en la loseta.
6. Cortante: comprobar $\phi V_c$ del nervio (el ACI permite 10 % más en nervaduras); si no alcanza, macizar junto a la viga.

## Lo que más se confunde

:::confusion
- **ln es la luz libre** (entre caras de vigas), no la distancia entre ejes.
- **Momento por metro vs. por nervio:** con nervios cada 0.50 m, el momento por nervio es la mitad del momento por metro.
- **Ancho a compresión:** en el positivo trabaja la loseta (b efectivo); en el negativo trabaja solo el nervio (bw).
- **Método 2 usa S (luz corta)** en todos los momentos, también en la dirección larga.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Losa nervada en una dirección

:::figura losas
{ "tipo": "una" }
:::

### Losa nervada en dos direcciones (Método 2)

:::figura losas
{ "tipo": "dos" }
:::
