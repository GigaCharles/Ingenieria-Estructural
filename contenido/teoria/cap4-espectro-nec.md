---
id: cap4-espectro-nec
capitulo: 4
parcial: 1
orden: 1
titulo: Espectro elástico de diseño NEC-2015
fuente: "CAPITULO 4 - IE 2024.pdf, pp. 16-24"
relacionados: { ejemplos: [ej-4-2], tareas: [tarea-6], modulo: espectros }
---

## Idea clave

:::clave
El espectro dice qué aceleración (en g) recibe una estructura según su período T. La NEC lo arma con tres datos: **dónde está** (Z y la región, η), **sobre qué suelo** (Fa, Fd, Fs) y **qué tan rígida es** (T).
:::

- Sismo de diseño: período de retorno de 475 años, es decir, 10 % de probabilidad de ser excedido en 50 años. Igual que en el ASCE 7-16.
- Z es la aceleración máxima en **roca**. El suelo la amplifica en la superficie y la estructura la amplifica otra vez.

## Los 5 pasos

1. **Z**, factor de zona sísmica (Tabla 1). Para cada población, usar la sección 10.2 de la NEC-SE-DS.
2. **Tipo de suelo** (Tabla 2) y con él **Fa, Fd, Fs** (Tablas 3, 4 y 5), leyendo la columna del valor de Z.
3. **η** según la región: 1.8 Costa (excepto Esmeraldas); 2.48 Sierra, Esmeraldas y Galápagos; 2.6 Oriente.
4. **To y Tc**, los períodos donde cambia la forma del espectro.
5. **Sa** en cada región del espectro.

## Esquema

:::esquema espectro-nec
:::

## Fórmulas

$$T_o = 0.10\,F_s\,\frac{F_d}{F_a}\qquad T_c = 0.55\,F_s\,\frac{F_d}{F_a}\qquad (4.9),\ (4.10)$$

| Región | Rango | Sa |
|---|---|---|
| 1 | $T \le T_o$ | $Z\,F_a\left[1+(\eta-1)\dfrac{T}{T_o}\right]$ (4.11) |
| 2 | $T_o < T \le T_c$ | $\eta\,Z\,F_a$ (4.12) |
| 3 | $T > T_c$ | $\eta\,Z\,F_a\left(\dfrac{T_c}{T}\right)^r$ (4.13) |

- $r = 1.0$ para suelos A a D; $r = 1.5$ para suelo E.
- Las tablas de Fa, Fd y Fs están en **Formulario y tablas**.

## Qué hace cada coeficiente

- **Fa** amplifica las aceleraciones de período corto: sube toda la meseta.
- **Fd** amplifica los desplazamientos: levanta la rama descendente.
- **Fs** representa el comportamiento no lineal del suelo: alarga la meseta (Tc más grande).
- En suelo blando y zona de alto peligro, Fa baja (0.85 en suelo E, zona VI) pero Tc crece mucho: meseta más baja y más larga.

## Espectro de desplazamientos

$$S_d = S_a\,g\left(\frac{T}{2\pi}\right)^2 \qquad T_L = 2.4\,F_d$$

A partir de $T_L$ el desplazamiento espectral se mantiene constante (CAPITULO 4, Fig. 9, p. 21).

## Lo que más se confunde

:::confusion
- **η depende de la región, no del suelo.** Guayaquil y Pedernales (Costa): η = 1.8.
- **Sa en T = 0 es Z·Fa**, no η·Z·Fa. La rama ascendente (región 1) es solo para modos distintos al fundamental.
- **r = 1.5 solo en suelo E.** En los demás la rama descendente cae con 1/T.
- **Zona VI** (Pedernales, Z ≥ 0.50): usar la última columna de las Tablas 3, 4 y 5.
- **Sa está en g.** Para pasar a m/s² se multiplica por 9.81.
- Las tablas se leen con **Z**, no con el nombre de la zona: confirmar el valor antes de entrar.
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Espectro elástico NEC-2015

:::figura espectros
{ "norma": "nec", "objetivo": "espectro" }
:::
