# Valoración de RANKD en el móvil

19 de diciembre de 2026 · rama `claude/simplificar-movil`

Cómo se ha hecho: he recorrido la app con las ocho cuentas demo a 390 px de ancho, abriendo las secciones y los formularios principales **sin guardar nada**. Las capturas del "antes" están en [docs/capturas-ux/antes](docs/capturas-ux/antes). "Tocables" es el número de botones, enlaces y campos que hay en la pantalla completa, contando la barra de abajo. "Pantallas" es cuántas veces hay que deslizar un móvil entero para llegar al final.

**Lo que no llegué a recorrer en esta fase:** el ancho de 375 px, las secciones interiores de Mi Esquina con las cuentas de aficionado y autónomo, la gestión del club con la cuenta de gimnasio, las pestañas "Premium" y "Mi Marca" de la marca, Logros, el modo "El Rincón" del temporizador, el panel de administración y Creator Studio. Las cifras salen de un contador automático: sirven para comparar, no son exactas al elemento.

---

## 1. Valoración general

**Rankd tiene un fondo muy bueno y una forma que lo tapa.** Lo que hay debajo (peso con ritmo de pesaje, fuerza con marcas, agenda, sparring, plan de comidas) es más completo que muchas apps de pago. El problema es que la app enseña todo a la vez y con la misma fuerza.

Lo que más daño hace, por orden:

1. **El peleador tiene dos apps dentro de una.** "Panel" (Inicio, Perfil, Material, Más) y "Mi Esquina" (9 secciones) tienen barras distintas, cabeceras distintas y se enlazan entre sí. Al entrar caes en el Panel, que no sirve para entrenar.
2. **La barra de abajo de Mi Esquina tiene 9 secciones que no caben.** Se ven 4 y media. Nutrición, Asesor, Ring y Temporizador están fuera de la vista.
3. **Hay escalones que no aportan.** En Fuerza pulsas "Registrar", llegas a otra pantalla con la misma foto y vuelves a pulsar "Registrar". Para apuntar la primera serie hacen falta 6 toques.
4. **Se enseñan cosas que no funcionan.** El Asesor ocupa un sitio fijo en la barra y sus tres pestañas dicen "muy pronto". La foto del plato también.
5. **Todo pesa igual.** Cada sección abre con la misma foto, la misma franja roja y el mismo título gigante. El rojo se usa para el botón principal, para la pestaña activa, para el filtro elegido, para el día de hoy y para adornos: deja de significar "pulsa aquí".
6. **Se repite el mismo aviso.** En el Resumen, "llevas 101 días sin pesarte" sale dos veces y "registra algo" otra más.

Lo que funciona y se queda: el botón **+** de registro rápido (peso en 2 toques), la tira de la semana, la tarjeta "Hoy", el mapa muscular, el temporizador y el plan de comidas por reglas.

| Qué | Nota |
| --- | --- |
| Utilidad de lo que hay | 8/10 |
| Se entiende en 3 segundos | 4/10 |
| Pocos toques para lo importante | 5/10 |
| Aspecto propio (no plantilla) | 5/10 |
| Coherencia entre cuentas | 4/10 |

---

## 2. Pantalla por pantalla

### Mi Esquina

| Pantalla | ¿Se entiende en 3 s? | Datos | Qué confunde | Qué se hace |
| --- | --- | --- | --- | --- |
| **Resumen** | A medias | 2,3 pantallas · 38 tocables | Tres avisos dicen casi lo mismo. El gimnasio, el informe y los 3 pasos de bienvenida alargan la página. | Pasa a llamarse **Hoy**: semana, una sola tarjeta con una acción, y tus cifras. Como mucho un aviso, y nunca repite la tarjeta. Gimnasio e informe pasan a Perfil. |
| **Agenda** | Sí | 1 pantalla · 24 tocables | Dos niveles de pestañas. Tres botones para lo mismo: "Planificar este día", "Plan semanal" y "Ver / Registrar". | Un solo nivel: Día, Semana, Mes. Un botón principal por día. Planificar la semana pasa a un botón secundario. |
| **Planificar día** | No | 9 grupos | Al planificar pregunta "¿Qué **has entrenado** hoy?". Empieza directamente por fuerza. | Paso a paso: qué, cuándo, detalles (opcional). Texto corregido. |
| **Peso** | Sí | 2,7 pantallas · 30 tocables | La foto y el botón "Categoría y pesaje" van antes que apuntar el peso. El historial sale entero, con una papelera roja en cada fila. | Arriba la cifra y apuntar. Debajo la gráfica. Historial de 5 filas y "ver todo". |
| **Fuerza (resumen)** | A medias | 1,8 pantallas · 25 tocables | "Entrar a Fuerza" y "Registrar" llevan al mismo sitio. | Se fusiona con la de dentro: una sola pantalla. |
| **Fuerza › Registrar** | No | 50 palabras · 2 botones rojos | Mezcla registrar y programar, cada uno con su botón rojo. | Registrar es la acción. Programar se hace en la Agenda, con pasos. |
| **Fuerza › Biblioteca** | No | **22 pantallas · 295 tocables** | Cuatro filas de filtros abiertas (más de 50 botones) y 205 ejercicios seguidos, todos con "CON FICHA" en rojo. | Buscador y grupo muscular. El resto de filtros, en un panel. De 20 en 20. |
| **Fuerza › Movilidad** | Sí | 1,7 pantallas · 36 tocables | Los filtros ocupan media pantalla. | Se queda, más compacta. |
| **Fuerza › Progresión** | No | 13 botones pequeños | Cuatro filas de filtros antes de ver nada. | Ejercicio y gráfica. Periodo y medida, en una línea. |
| **Actividad** | A medias | **4,1 pantallas · 53 tocables** | Tres gráficas seguidas, dos de ellas vacías. Historial entero con editar y borrar en cada fila. | Registrar, tu semana e historial de 5. Las gráficas solo salen si hay datos. |
| **Nutrición (resumen)** | Sí | 1,8 pantallas | Las calorías y los macros salen dos veces. Las comidas no se pueden tocar. | Se fusiona con el diario. Cada comida se toca para apuntar. |
| **Nutrición (dentro)** | No | **6 pestañas** | Una no funciona (Foto) y otra es solo lectura (Guía). | Tres: Diario, Plan y Suplementos. El agua va dentro del Diario. |
| **Asesor de comida** | A medias | 3,9 pantallas · 79 tocables | Diez preguntas abiertas a la vez. | Funciona y se queda como **Plan**. Lo opcional, plegado. |
| **Asesor** | — | 3 pestañas | Ninguna funciona mientras la conexión esté en pausa. | Sale de la barra. Queda una línea "disponible pronto" en Perfil. |
| **Ring** | Sí | 4 pestañas | Documentos es papeleo, no entrenamiento. | Se queda con sparring, combates y técnica. Documentos pasa a Perfil. |
| **Nuevo sparring** | A medias | 16 botones pequeños | 9 campos a la vez, con emojis de fuego. | Lo básico arriba y lo demás en "más detalles". |
| **Temporizador** | Sí | 2,8 pantallas · 34 tocables | Formatos rápidos y configuración libre abiertos a la vez. | Se elige formato y se empieza. La configuración libre, plegada. |

### Panel del peleador

| Pantalla | Qué confunde | Qué se hace |
| --- | --- | --- |
| **Inicio** (60 palabras, 17 tocables) | No hay nada que hacer aquí: cuatro contadores a cero y accesos a otras secciones. | Desaparece. Su contenido útil (ficha, récord, visibilidad) pasa a **Perfil**. |
| **Mi Perfil** (2,8 pantallas, 43 tocables) | Formulario de 20 campos siempre abierto. | Perfil enseña tu ficha. Editar es una pantalla aparte. |
| **Más** | Cajón con 10 cuadros iguales. | Desaparece: Perfil es una lista ordenada. |
| **Material** | Las pestañas salen pegadas, sin estilo ("Mi equipoMarcasAsesor"): **está roto**. | Se arregla. Sale de la barra y entra en Perfil. |
| **Verificación** | Cuatro bloques para un botón. | Se queda con el estado, los requisitos y el botón. |

### Paneles de las demás cuentas

| Cuenta | Qué confunde | Qué se hace |
| --- | --- | --- |
| **Promotora, gimnasio y manager** | Cuatro contadores a cero y cuatro tarjetas grandes que repiten la barra de abajo. "Crear" sale dos veces. | Inicio con lo pendiente y una acción principal. Sin tarjetas repetidas. |
| **Buscar peleadores** | **17,5 pantallas**, con 50 botones rojos iguales. | De 12 en 12. El rojo, solo en la ficha. |
| **Marca** | "Función 1", "Función 2" y tres consejos genéricos. Dorado y rojo a la vez. | Inicio con las visitas de tu escaparate y tus productos. Fuera los consejos. |
| **Entrenador** | Es la más clara. Su menú está arriba y cortado, cuando en el resto de la app está abajo. Los accesos repiten el menú. | Barra de abajo como las demás. Inicio con lo de hoy. |

### Páginas públicas

| Página | Datos | Qué confunde | Qué se hace |
| --- | --- | --- | --- |
| **Portada** | **10,2 pantallas · 75 tocables** | Repite tres veces quién puede usar Rankd. | A la mitad: qué es, Mi Esquina, peleadores y crear cuenta. |
| **Peleadores** | **21 pantallas** | Seis cuadros de disciplina, tres órdenes y destacados antes de la lista. | Buscador, filtros en un panel y lista de 12 en 12. |
| **Ficha del peleador** | 2,7 pantallas | El récord sale tres veces y las visitas, dos. | Una vez cada cosa. |
| **Oportunidades** | 34 tocables | El tipo se filtra dos veces. | Un solo filtro y el resto en un panel. |
| **Tienda** | 3,6 pantallas | Enseña productos que no existen. | Se quita. |
| **Pie de página** | Más de una pantalla en todas | También sale con la sesión iniciada, con "Crear cuenta gratis". | Más corto, y no sale dentro de la app. |

### Formularios

- El botón principal ya está abajo en las hojas nuevas. Se mantiene y se extiende.
- Hay botones de menos de 40 px en casi todas las pantallas (40 en Actividad). Mínimo, 44.
- Los paneles que suben desde abajo no se anuncian como ventana a los lectores de pantalla. Se corrige.

---

## 3. Qué propongo quitar de la interfaz

Nada de esto borra datos: las tablas y lo que hayan guardado los usuarios se quedan como están. Cada eliminación lleva su propio commit.

| # | Qué se quita | Por qué | Dónde queda | Estado |
| --- | --- | --- | --- | --- |
| Q1 | **Asesor** de la barra (Consulta, Plan y Sesión) | No funciona mientras esté en pausa y ocupa el sitio de algo útil | Aviso "disponible pronto" en Perfil. El código se conserva para cuando vuelva | Hecho. En Perfil pone "Asesor · Disponible pronto" |
| Q2 | Pestaña **Foto** del plato | No funciona todavía | Se conserva el código | Hecho. El código sigue guardado |
| Q3 | Pestaña **Guía** de nutrición | Texto largo que se lee una vez | Enlace al final del Diario | Hecho. Ahora es un enlace al final del Diario |
| Q4 | **Inicio** del panel del peleador | Contadores a cero y accesos repetidos | Perfil | Hecho |
| Q5 | Resumen intermedio de **Fuerza** y de **Nutrición** | Un escalón de más | Fusionados con la pantalla de trabajo | Hecho |
| Q6 | **Programar** dentro de Fuerza | Repite lo que hace la Agenda | Agenda | Hecho. En Fuerza queda un enlace a la Agenda |
| Q7 | Pestaña **Asesor** de Material | No funciona todavía | Se conserva el código | Hecho. El código sigue guardado |
| Q8 | **Tienda** | No hay nada que vender | Se quita la página; el enlace antiguo lleva a Marcas. Vuelve cuando haya producto | Hecho |
| Q9 | Tarjetas repetidas en los paneles y consejos de la marca | Repiten la barra o son relleno | — | Hecho |
| Q10 | **Compartir progreso** | Ningún botón lleva a esa pantalla: ya era inaccesible | Se conserva el código | Hecho. El código sigue guardado |
| Q11 | Bloques repetidos de la **portada**: peleadores, ofertas, marcas, caminos, contacto | Decían lo mismo tres veces; si fallaba la conexión salían peleadores inventados | Todo está en el menú y en el pie. La portada enseña la app con capturas reales, para quién es y cuatro preguntas | Hecho |
| Q12 | Fotos con franja roja en la cabecera de cada sección | Empujan lo importante hacia abajo y hacen que todo parezca igual | Se quedan donde dicen algo: tarjeta de Hoy y portada | Hecho |
| Q13 | En el **Temporizador**: filtro por "trabajo", categorías de combinaciones, vista previa de la sesión en bloques y ventanas de vídeo de técnica | Opciones que se abrían todas a la vez. De los vídeos no había ningún archivo | Se elige por deporte, nivel o buscando el golpe | Hecho |
| Q14 | En **Nutrición**: botón "Apuntar en el diario" aparte del de "Marcar hecha", barra de progreso del plan, objetivo repetido dentro del Plan y filtro de la biblioteca de suplementos | Eran dos toques para lo mismo y datos que ya están en el Diario | Comer un plato del plan lo tacha y lo apunta de un toque | Hecho |
| Q15 | En **Material**: formulario completo para cada pieza y filtro de marcas por nivel | Nueve campos para decir "tengo guantes" | Se toca la pieza y ya está; la fecha y la marca se cambian dentro | Hecho |
| Q16 | En los **entrenos guiados**: anillo, tabla de todos los tramos debajo y segunda fila de botones | Cuatro bloques que leer con las manos ocupadas | Un tramo a pantalla completa. Los demás, en el botón de lista | Hecho |
| Q17 | En la **ficha del peleador**: formulario "Me interesa", contador de visitas y récord repetido tres veces | El formulario llegaba a administración, no al peleador. El contador no subía con las visitas | Un solo botón, **Escribir**, que abre el chat | Hecho |
| Q18 | En **Peleadores** (marcas): número de seguidores | Era inventado: salía de una fórmula, no de sus redes | — | Hecho |
| Q19 | En **Verificación**: nota adicional y ejemplos de insignias | La nota se perdía: no se guardaba en ningún sitio | Estado, qué hace falta y un botón | Hecho |
| Q20 | En el **directorio**: deducir el país del visitante | Consultaba a una web externa sin avisar | Se elige el país en Filtros | Hecho |
| Q21 | **Galería** del gimnasio | Las fotos que subía no se veían en ninguna página | Vuelve cuando el gimnasio tenga ficha pública. Las fotos subidas siguen guardadas | Hecho |
| Q22 | Enlace a **Instagram** del pie de página y la misma dirección en los datos para Google | La cuenta todavía no existe: el enlace no llevaba a nada nuestro | Vuelve cuando Ángel cree la cuenta y pase el enlace. Van en `Footer.tsx` y en `index.html` (`sameAs`) | Hecho |

---

## 4. Nueva navegación en el móvil

Una sola barra abajo, igual en toda la app, con cinco sitios como máximo. Arriba, siempre lo mismo: logo, mensajes y avisos.

| Cuenta | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| **Peleador y aficionado** | Hoy | Agenda | **+ Registrar** | Progreso | Perfil |
| **Entrenador** | Hoy | Plan | Grupo | Temporizador | Perfil |
| **Promotora** | Inicio | Eventos | Ofertas | Peleadores | Perfil |
| **Gimnasio** | Inicio | Club | Ofertas | Peleadores | Perfil |
| **Manager** | Inicio | Ofertas | Candidatos | Peleadores | Perfil |
| **Marca** | Inicio | Productos | Patrocinios | Peleadores | Perfil |

- **Progreso** reúne lo que mides: Peso, Fuerza, Actividad, Nutrición y Ring. Los cinco se ven siempre arriba, sin cajón "Más", y la app recuerda el último que abriste. De Peso a Fuerza hay un toque.
- **Hoy** lleva directo a Peso y a Nutrición desde sus cifras.
- **Perfil** es una lista: tu ficha, récord, oportunidades, vídeos, documentos, material, gimnasio, noticias, ajustes y salir.
- En el ordenador, los mismos sitios en una columna a la izquierda.

En septiembre me pediste no meter secciones en un menú "Más", porque obligaba a un toque de más para llegar a Peso. Por eso Progreso no es un cajón: es una pantalla con las cinco pestañas a la vista.

### Diseño

- **Rojo**: solo el botón principal y los avisos importantes. Lo elegido (pestaña, filtro, día) va en blanco.
- **Dorado**: solo méritos, como una marca personal o un título.
- **Letra**: la grande (Bebas) para títulos y cifras. Inter para todo lo demás. Fuera las etiquetas pequeñas en mayúsculas separadas.
- **Tarjetas**: menos cajas dentro de cajas. Las listas son filas con una línea fina.
- **Un solo sitio** para colores, letras y medidas. Hoy hay tres archivos que definen lo mismo, y dos versiones del set de iconos cargándose a la vez.

---

## 4 bis. Fallos encontrados por el camino

- **Temporizador**: los asaltos se guardaban en un diario antiguo que ya no se ve. Ahora van a Actividad.
- **Patrocinar** (marcas): el botón decía "Interés registrado" y no hacía nada. Ahora abre una conversación con el organizador.
- **Candidatos** (marcas): no había forma de ver quién respondía a sus patrocinios. Ahora tienen la pestaña Candidatos.
- **Mensajes**: lo que te escribían no aparecía hasta recargar. Ahora se repasa solo cada 15 segundos.
- **Hoy**: la tarjeta del entreno ponía "Ya lo he hecho" donde debía decir "Hoy toca".
- **Cómo funciona**: prometía vender entradas con aforo y reservas dentro de Rankd, y eso no existe. Ahora dice lo que hay.
- **Evento en borrador**: con el enlace lo veía cualquiera. Ahora solo quien lo crea.
- **Perfil oculto**: la app decía "Solo lo ves tú", pero con el enlace lo veía cualquiera. La pantalla ya lo respeta. **Falta cerrarlo también en la base de datos** (permisos): se puede seguir leyendo desde fuera de la app.

## 4 ter. Lo que pidió Ángel al revisarlo (21 de diciembre)

- **Agenda, vista Día**: más recogida. Lo planificado y lo apuntado van en una sola lista, cada bloque con su icono y un círculo para marcarlo. El botón rojo grande pasa a ser "Añadir al día", discreto.
- **Minutos**: fuera de la Agenda (día y semana). Siguen guardados.
- **Punto rojo** (avisos y mensajes): ahora es un punto pequeño en la esquina del icono, sin número.
- **Progresión**: "Por grupo" abre en el último grupo que entrenaste. Con "Volumen" ya no sale "mejora +417 kg", que no significaba nada.
- **Máquinas de distintos gimnasios**: en máquina y polea, el campo "¿Qué máquina?" va a la vista y se rellena con la última que usaste. "La última vez" y la progresión comparan solo con esa máquina.
- **Nutrición**: la guía y el aviso legal van abajo del todo, apartados y en una línea.
- **Asesor de comida**: nueva pregunta "¿Con qué cocinas?": "Elígelo tú" (te monta el menú y te da la lista de la compra) o "Con lo que suelo comprar" (tus productos y lo que tienes en casa, juntos).
- **Temporizador**: pantalla nueva en marcha (anillo que se vacía, color de la fase en toda la pantalla, el borde late en los últimos 10 segundos). Sonidos nuevos: campana de ring de verdad al empezar, "clac-clac-clac" de madera a los 10 segundos y tres campanadas al acabar el asalto. Botones para probar cada uno.
- **Muñeco animado** (dibujo propio, sin descargar nada):
  - Cuentas de aficionado, temporizador "Con voz": al tocar una combinación, un muñeco la hace golpe a golpe, con cámara lenta, cómo se hace cada golpe y el botón **Añadir**.
  - Biblioteca: primero los grupos musculares, cada uno con su muñeco. Dentro, una lista corta. Al abrir un ejercicio, el muñeco lo hace. Los 205 ejercicios tienen dibujo (ver 4 quinquies).
  - Movilidad y estiramientos: los 46 con muñeco (ver 4 quinquies).
- **Cómo funciona**: nueva opción "Aficionado", que empieza por Mi Esquina.
- **Actividad**: cada deporte ya tenía sus datos propios. Hyrox: sus 8 estaciones. CrossFit, funcional y calistenia: el formato del WOD (AMRAP, For Time, EMOM, Tabata). Cuerda: saltos, dobles y series.

## 4 quáter. Segunda revisión de Ángel (22 de diciembre)

- **Abrir la app con la sesión iniciada** lleva siempre a Hoy, se abra desde donde se abra. Al salir, vuelve la portada.
- **Ring**: sale de Progreso (que mide cosas) y vive con tu récord, en el Perfil: se toca el récord y se abren combates, sparring y técnica. Los enlaces antiguos siguen llevando a él.
- **Temporizador**: es una acción, no un dato. Está en Hoy (con foto) y en el botón central. Al lado, Combinaciones (aficionado) o Sparring (competidor).
- **Registrar**: se queda con su nombre y su sitio. Dentro, peso y agua arriba y seis accesos en cuadrícula en lugar de una lista.
- **Perfil**: Oportunidades, Marcas y Noticias en carruseles; tus cosas (vídeos, títulos, documentos…) en cuadrícula; avisos, idioma, informe, ayuda y salir dentro de "Ajustes". No se ha quitado ninguna sección.
- **Combinaciones con muñeco**: pestaña propia en el temporizador. Tocas un golpe, ves cómo se hace, lo añades, ordenas, guardas y lo entrenas con la voz. Se guardan en el teléfono, no en la base de datos.
- **Noticias**: los dos medios en español habían cerrado su dirección y no salía ninguno. Ahora hay tres (Espabox, Mundo Deportivo y Sport). Fuera el críquet, el hockey y el wrestling que se colaban.
- **Bienvenida del aficionado**: su correo habla de Mi Esquina. Recibía el del competidor.
- **Temporizador en marcha**: botón para saltar el descanso, y el sonido vuelve solo tras una llamada.

## 4 quinquies. Muñecos completos (22 de diciembre)

- **Los 205 ejercicios y los 46 movimientos de movilidad** tienen su dibujo animado, hecho por nosotros (sin fotos ni vídeos de nadie). Son 196 dibujos de ejercicios: solo comparten dibujo los que se hacen igual, como la dominada normal y la lastrada.
- El muñeco ahora mueve cuello, columna, muñecas y tobillos, y sale el material: barra, mancuernas, poleas, máquinas, bancos, trineo, neumático, balón, cuerdas y bandas.
- Se han rehecho los que no eran fieles: "Colgarse de la barra" hacía dominadas y "Paseo maleta" llevaba dos pesas.
- **Guardia**: diestra y zurda salían cambiadas en Combinaciones. Corregido.
- La biblioteca y la movilidad se descargan al entrar en ellas: Mi Esquina abre con la mitad de peso (de 176 a 90 KB).
- Si se añade un ejercicio sin dibujo, un test avisa (`tests/figures.test.mjs`). Los nombres se enlazan en `src/components/app/figure/exercises.ts`.
- Sin comprobar: la técnica está dibujada siguiendo las fichas de la app; no la ha revisado un entrenador.

## 4 sexies. Fotos en Agenda, Peso, Actividad y Nutrición (22 de diciembre)

- Cada una lleva una foto detrás de su primera tarjeta, con los datos encima. No se ha quitado ni movido nada. Fuerza e Inicio se quedan como estaban.
- Con la cuenta vacía también sale la foto, con una frase que dice qué hacer. En Peso, antes no salía nada.
- Las cuatro son de Unsplash, de uso gratuito también comercial, y pesan 90 KB entre todas. En Peso, una báscula (Ángel la prefirió a un boxeador). Autores en `DISENO_DIRECCION.md`.

## 4 septies. Figuras y pantalla de Fuerza (23 de diciembre)

- **Figura nueva, hecha por nosotros**: cuerpo atlético con la musculatura en gris, sin cara, y en rojo el músculo que trabaja. La usan los golpes, los 205 ejercicios y los 46 estiramientos y movimientos de movilidad. Las capturas que pasó Ángel solo sirvieron para la estructura: no se ha copiado nada.
- **Ficha de ejercicio**: figura grande con pausa y cámara lenta; pestañas Resumen, Historial e Indicaciones; gráfica con mayor peso, 1RM y mejor serie, y récords. Sustituye a cifras como "mejora 417 kg".
- **Rutina**: título, "Comenzar rutina", gráfica de volumen o repeticiones y la lista de ejercicios con su miniatura y su tabla Serie / KG / Reps. Falta el selector "Duración": la app no guarda cuánto dura un entreno de fuerza.
- **Golpes y defensas**: los seis golpes, esquivas, bloqueo, rodilla, patada y codo, con giro de cadera, la otra mano en la cara y vuelta a la guardia. Una flecha marca el recorrido. En diestra y zurda, y encadenados sin volver a cero.
- **Máquinas de gimnasio**: rehechas con volumen, placas, poleas y cables, a petición de Ángel.
- **Estiramientos y movilidad**: los 46 hacen lo que dice su explicación, sobre esterilla cuando toca. Entran despacio, se mantienen y salen despacio.
- **Vídeos con licencia**: un ejercicio pasa de figura a vídeo cambiando una línea. Comparación de bibliotecas en `ANIMACIONES_OPCIONES.md`; no se ha comprado nada.
- En Fuerza, la pestaña y la zona elegidas se ven siempre: "Movilidad" quedaba fuera de la pantalla.
- Con "reducir movimiento" activado en el teléfono, la figura no arranca sola: enseña quieta la postura clave.
- Sin comprobar: la fluidez en un iPhone de verdad (en el ordenador de pruebas, unas 50 imágenes por segundo) y la técnica, que no la ha revisado un entrenador.

## 5. Siguientes pasos (huecos, sin construir)

1. **Campamento con fecha**: crear "mi próxima pelea" (rival, fecha, peso) y que Hoy, Peso y Agenda cuenten hacia atrás. Es el núcleo del producto y hoy está repartido.
2. **Avisos en el móvil** con la app cerrada. Hoy solo salen en la campana.
3. **Que el entrenador vea el peso** de su boxeador, si este lo autoriza.
4. **Registrar sin conexión** en el gimnasio y que se guarde después.
5. **Noticias**: depende de medios externos. En local no carga y hay que comprobarlo publicado.
6. **Asesor**: cuando vuelva, mejor dentro de cada pantalla ("¿qué ceno con lo que me queda hoy?") que como sección aparte.
7. **Visitas de la ficha**: un contador de verdad, que sume las visitas de otros.
8. **Ficha pública del gimnasio**: horarios, entrenadores y fotos, para que alguien que busca dónde entrenar lo encuentre.
