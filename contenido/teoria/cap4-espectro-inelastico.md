---
id: cap4-espectro-inelastico
capitulo: 4
parcial: 1
orden: 3
titulo: Espectro inelástico y factor R
fuente: "CAPITULO 4 - IE 2024.pdf, pp. 1, 25-27"
relacionados: { ejemplos: [ej-4-2], tareas: [tarea-6], modulo: espectros }
---

## Idea clave

:::clave
Los edificios convencionales no se diseñan para quedarse elásticos en el sismo severo. Se diseñan con una fuerza menor (el espectro elástico dividido para **R**) y se les da **ductilidad** para que disipen energía con daño controlado: rótulas plásticas.
:::

- Ventaja: estructura económica.
- Condición: la estructura debe tener ductilidad suficiente, porque su resistencia queda muy por debajo de la elástica.
- Mientras mayor es R, mayor ductilidad se le exige a la estructura.

## Cómo se construye

1. Construir el espectro **elástico** (NEC o ASCE).
2. **Dividir** sus ordenadas para R y **multiplicar** por el factor de importancia (I = 1.0 en oficinas y departamentos).
3. En el ASCE, no bajar del **Cs mínimo**.

| Norma | Ordenada inelástica |
|---|---|
| NEC-2015 | $S_{a,inel} = \dfrac{I\,S_a}{R\,\phi_P\,\phi_E}$ |
| ASCE 7-16 | $C_s = \dfrac{S_a}{R/I_e} \ge C_{s,mín}$ |

$$C_{s,mín} = 0.044\,S_{DS}\,I_e \ge 0.01;\qquad \text{si } S_1 \ge 0.6g:\ C_{s,mín} \ge \frac{0.5\,S_1}{R/I_e}\quad(4.14)$$

- Pórticos especiales de hormigón armado o acero resistentes a momento: **R = 8** (NEC-2015 y ASCE 7-16). La NEC 2011 usaba R = 6 (Cap. 4, Tabla 14).
- φP y φE castigan las irregularidades en planta y elevación (NEC-SE-DS 5.2). En estructura regular valen 1.0.
- El período desde el que manda Cs mínimo en el ASCE: $T^* = S_{D1}/[(R/I_e)\,C_{s,mín}]$.

## Esquema

:::esquema espectro-inelastico
:::

## Dónde se forman las rótulas

- En los pórticos de edificios convencionales las rótulas aparecen en los **extremos de las vigas** y en la **base de las columnas** de planta baja (Cap. 4, p. 27).
- No se esperan en la parte central de las vigas.

## Lo que más se confunde

:::confusion
- **I no entra en el espectro elástico.** Se aplica al pasar al inelástico.
- **Inelástico ≠ más resistente.** Un R mayor da fuerzas menores, pero exige más ductilidad y detallado.
- **La NEC no tiene un Cs mínimo como el del ASCE**: su espectro inelástico es simplemente Sa·I/(R·φP·φE).
- **Sa o Cs:** cuando el espectro es inelástico ya no se habla de Sa sino de Cs, el coeficiente de respuesta sísmica (en ambas normas).
:::

## En dibujo

Los dibujos se generan con la calculadora. Use el enlace para cambiar los datos y ver cómo cambian.

### Espectros elástico e inelástico, NEC y ASCE superpuestos

:::figura espectros
{ "norma": "ambas", "objetivo": "inelastico" }
:::
