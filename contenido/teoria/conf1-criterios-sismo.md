---
id: conf1-criterios-sismo
capitulo: 4
parcial: 1
orden: 0
titulo: Criterios básicos: daños, fuerzas de inercia y desempeño
fuente: "CONFERENCIA 1 Criterios Rev. 2024.pdf (Dr. Pedro Rojas Cruz, junio 2024), pp. 4-49 y 90-107"
relacionados: { }
---

## Idea clave

:::clave
Los sismos recientes han causado **pérdidas económicas y humanas excesivas** por daños y colapsos. Casi siempre la causa es conocida: mal suelo, demanda subestimada, mala configuración, mal sistema, detallado no dúctil o mala construcción. El **diseño basado en desempeño** busca, además de salvar vidas, **controlar el daño** para reducir esas pérdidas.
:::

## Por qué importa (pp. 4-38)

- Sismos con más muertes citados: Haití 2010 (M 7.0, unas 222 500 víctimas), Sichuan, China 2008 (M 7.9) y Pakistán 2005 (M 7.6).
- Sumatra 2004 (M 9.0): el desastre más devastador de los tiempos modernos, sobre todo por el **tsunami**. En Banda Aceh hubo colapsos por **"viga fuerte - columna débil"** y falta de refuerzo por cortante en el nudo (pp. 20-21).
- Mayores pérdidas económicas: Kobe 1995 (M 6.9; más de 100 000 edificios destruidos, 1 de cada 5) y Northridge 1994 (M 6.7).

### Tsunami (pp. 11-17)

Un sismo genera tsunami solo si se cumplen las tres condiciones:

1. Epicentro bajo el océano o cerca de él.
2. La falla levanta o hunde el fondo marino (movimiento **vertical**) en un área grande.
3. **Magnitud grande (> 7.5) y foco poco profundo (< 70 km).**

En mar abierto la ola viaja a más de 800 km/h con pocos centímetros de altura; al llegar a la costa se frena y crece hasta decenas de metros. Suele venir en **serie de olas** y la primera rara vez es la mayor. Que el mar se retire de golpe es una señal previa.

## Causas más comunes de daños (pp. 40-46)

| Causa | Ejemplo de la conferencia |
|---|---|
| Falla de la cimentación (licuefacción, deslizamiento) | Perú 2001: casa sobre relleno no consolidado, sin diseñador estructural |
| Estimación inadecuada de la **demanda** (amplitud, frecuencia, duración) | El espectro del sismo real superó al de diseño; el código se corrigió después |
| Configuración geométrica inadecuada | Por espacio, uso o diseño arquitectónico |
| Sistema estructural inadecuado | |
| Detallado estructural inadecuado (no dúctil) | |
| Mala calidad de la construcción | |

## Fuerzas de inercia (pp. 48-49 y 112)

:::clave
El suelo se mueve y la base del edificio lo sigue, pero la masa de arriba "quiere" quedarse en su sitio: aparece una **fuerza de inercia** $F = m\,a$ en cada piso, donde está concentrada la masa.
:::

Recorrido de la fuerza (camino de carga):

**losa de piso → muros y/o columnas → cimentación → suelo**

Por eso cada eslabón de ese camino debe tener resistencia y ductilidad; si uno falla, la cadena se corta.

## Diseño basado en desempeño (pp. 90-107)

### Filosofía tradicional (UBC 1988)

| Sismo | Daño aceptado |
|---|---|
| Pequeño | Ninguno |
| Moderado | No estructural (estructural mínimo) |
| Severo | Estructural, pero **sin colapso** |

### Qué es y por qué (FEMA 349)

Es una metodología para diseñar edificios con un desempeño sísmico **estimable y confiable**. Además de proteger la vida, **controla el daño** para minimizar las pérdidas económicas y sociales.

### Objetivos de diseño por desempeño (FEMA 350)

**ODD = nivel de sismo (NS) + nivel de desempeño sísmico (NDS).**

Niveles de sismo (filas de la matriz):

| Nivel | Definición en la conferencia |
|---|---|
| Sismo probable máximo (MPE) | 50 % de excedencia en 50 años |
| Sismo base de diseño (DBE) | 2/3 del MCE |
| Sismo considerado máximo (MCE) | 2 % de excedencia en 50 años |

Niveles de desempeño (columnas): **Operacional (O), Ocupación inmediata (OI), Protección de la vida (PV), Prevención del colapso (PC).**

### Derivas asociadas a cada nivel, pórticos de concreto reforzado (FEMA 273-356, p. 98)

| Nivel | Deriva transitoria | Deriva permanente |
|---|---|---|
| Ocupación inmediata | 1 % | Despreciable |
| Protección de la vida | 2 % | 1 % |
| Prevención del colapso | 4 % | 4 % |

Daño típico (pp. 96-97): en OI, fisuras menores y fluencia limitada; en PV, daño extenso en vigas y grietas por cortante en columnas; en PC, articulaciones plásticas, daño severo en columnas cortas y en juntas, algo de pandeo del refuerzo.

### Limitaciones (pp. 103-107)

- El IBC 2003 no da métodos directos para verificar el desempeño real; lo regula de forma indirecta con el sistema estructural, el detallado, las fuerzas de diseño y la deriva admisible.
- FEMA 350 (edificios nuevos de acero) y ATC 40 (edificios existentes de concreto) sí evalúan desempeño, pero son costosos en tiempo y recursos. FEMA 350 y 450 **no son códigos**: son recomendaciones que se van incorporando.

## Lo que más se confunde

:::confusion
- **No todo sismo grande genera tsunami**: hacen falta movimiento vertical del fondo marino, M > 7.5 **y** foco < 70 km.
- **La fuerza sísmica no "llega de afuera"**: es inercia de la propia masa del edificio. Más peso, más fuerza.
- **Viga fuerte - columna débil es lo que NO se quiere**: el criterio de diseño es columna fuerte - viga débil.
- En la matriz FEMA 350, **filas = nivel de sismo** y **columnas = nivel de desempeño**. MCE = 2 % en 50 años; MPE = 50 % en 50 años.
- Este tema sigue en el Parcial 2 con la configuración, el golpeteo y la torsión (ver "Configuración geométrica, golpeteo y torsión").
:::
