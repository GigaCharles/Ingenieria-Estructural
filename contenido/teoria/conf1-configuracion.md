---
id: conf1-configuracion
capitulo: 5
parcial: 2
orden: 9
titulo: Configuración geométrica, golpeteo y torsión
fuente: "CONFERENCIA 1 Criterios Rev. 2024.pdf (Dr. Pedro Rojas Cruz, junio 2024), pp. 51-88 y 113"
relacionados: { modulo: irregularidades }
---

## Idea clave

:::clave
La forma del edificio decide buena parte de su comportamiento sísmico. **Plantas simples y regulares, sin cambios bruscos en altura y con masa y rigidez repartidas de forma uniforme** se comportan bien. Las irregularidades concentran fuerzas, generan torsión y llevan a colapsos.
:::

## Proporciones del edificio (pp. 51-54)

Los edificios con una dimensión mucho mayor o menor que las otras dos generalmente **no tienen buen desempeño**:

| Caso | Problema observado |
|---|---|
| Muy alto (esbelto) | Ciudad de México 1985: daño severo en columnas de esquina y de fachada; uno similar colapsó |
| Muy largo | Kobe 1995: colapso parcial o total del primer piso alto, muy común |
| Demasiada área en planta | Ciudad de México 1985: daño en pisos superiores |

## Configuración horizontal (en planta) (pp. 55-59)

- Plantas **simples y regulares**: buen desempeño.
- Plantas en **T, L o curvas**: deben evitarse.
- Si la planta es irregular, se **subdivide en plantas simples y regulares mediante juntas sísmicas**.

## Configuración vertical (en elevación) (pp. 60-70)

- Una discontinuidad produce un **cambio brusco en las fuerzas de inercia** en ese nivel.
- **Entrepiso débil** = le falta **resistencia**. **Entrepiso suave** = le falta **rigidez**.
- Caso clásico: Hospital Olive View, San Fernando 1971, con entrepiso suave.
- Edificios en **terreno con pendiente**: columnas de alturas distintas en un mismo piso.
- **Evitar columnas flotantes** (que nacen sobre una viga): la columna debe ser continua hasta la cimentación.
- Evitar **miembros estructurales discontinuos** (muros que se cortan en un piso).
- La rigidez de entrepiso no debe variar bruscamente con la altura.

## Golpeteo entre edificios (pp. 72-77)

Edificios vecinos muy juntos, que vibran distinto, **chocan entre sí** durante el sismo. En Ciudad de México 1985 hubo golpeteo repetido (por ejemplo, el Hotel de Carlo), incluido el de una estructura muy rígida contra su vecina. La conferencia lo muestra también en Guayaquil.

## Torsión en planta (pp. 79-88)

| Situación | Efecto |
|---|---|
| Elementos verticales iguales y repartidos uniformemente | Todos los puntos del piso se desplazan lo mismo: **sin torsión** |
| Más masa en un lado del edificio | El piso gira: **torsión** (lado pesado vs. lado liviano) |
| Edificio en terreno con pendiente | **Torsión** |
| Elementos verticales distintos en uno o dos sentidos | **Torsión alrededor del eje vertical** |

Al girar, los elementos verticales más alejados del centro de giro se desplazan más y **sufren más daño**. Casos: Ciudad de México 1985 (planta triangular, distorsión severa), Filipinas 1976 y un edificio de parqueos en Kobe 1995 con **piso suave (irregularidad vertical) y torsión (irregularidad horizontal) a la vez**.

## Cómo lo trata la norma

Estas ideas son las que la NEC-SE-DS convierte en los coeficientes **φP** (planta, Tabla 13) y **φE** (elevación, Tabla 14). Ver el tema "Irregularidades en planta y elevación" y su calculadora.

## Lo que más se confunde

:::confusion
- **Débil ≠ suave**: débil es falta de **resistencia**; suave (o flexible) es falta de **rigidez**.
- **La torsión no depende solo de la forma**: aparece cuando el centro de masa y el de rigidez no coinciden (masa cargada a un lado o elementos verticales desiguales), aun en planta rectangular.
- **La solución a una planta en L no es reforzarla**, sino separarla con **juntas sísmicas** en partes regulares.
- Las fuerzas de inercia y el diseño por desempeño de esta misma conferencia van en el Parcial 1 (ver "Criterios básicos: daños, fuerzas de inercia y desempeño").
:::
