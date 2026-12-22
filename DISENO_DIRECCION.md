# RANKD · Dirección visual

## Qué busca cada persona

Una persona que llega desde una velada quiere saber si aquí hay sitio para su deporte. Un promotor necesita localizar un perfil por disciplina, peso y disponibilidad. Quien abre Mi Esquina en el gimnasio quiere consultar el día y registrar algo en pocos segundos. La identidad puede ser común, pero cada una de esas tres tareas necesita un ritmo diferente.

He revisado las rutas, componentes y textos de la aplicación. En Chrome, a 375 × 812 y 1440 × 900, he recorrido el inicio tras el acceso de preestreno, los directorios, eventos, noticias, oportunidades, la presentación de Mi Esquina, cómo funciona, tienda, registro y acceso. He visitado el resumen de competición y afición y las vistas iniciales de las ocho cuentas de demostración, incluidos los dos espacios de entrenador. Las propuestas para el resto, como los flujos privados, los formularios finales y administración, parten del código. No he enviado mensajes ni cambiado registros de entrenamiento.

## Concepto · A pie de ring

La referencia es una retransmisión deportiva en tres momentos. La entrada es el cartel de la velada, el directorio es la ficha de los participantes y el resumen es la pizarra de la esquina. Una doble barra roja inclinada, letras altas, cifras alineadas, fondo carbón y fotografía lateral relacionan las tres vistas. Cada pantalla tiene una sola zona dominante. En el móvil el primer gesto útil debe estar al alcance aunque falte una foto o haya avisos pendientes.

### Materiales

- Se mantienen los colores de la marca y del logo. Negro tinta `#070707` para el fondo, carbón `#121215` y `#1A1A1E` para niveles de información, blanco para lectura, gris claro para contexto y rojo RANKD `#E10600` para actuar o señalar el día elegido. El oro `#C9A84C` distingue un mérito. El verde acompaña una indicación de disponibilidad o logro. Las variaciones de contraste se definen en un único bloque de variables del piloto que reutiliza las de RANKD.
- Bebas Neue recoge el carácter de un cartel en títulos y cifras, Inter sostiene la lectura y los controles, y Barlow Condensed da ritmo a los rótulos cortos. Se conserva el tratamiento del logotipo. Botones de al menos 44 px cuando hay espacio, líneas finas, esquinas contenidas y áreas amplias entre secciones.
- Fotografías del archivo de RANKD. Silueta a contraluz para la entrada, material de entrenamiento en el resumen y ambiente de velada en el directorio. Encuadre cerrado, grano propio de la foto, negros profundos, luz blanca y franjas rojas. Mantener el foco visual fuera del texto, tapar marcas y evitar caras reconocibles. Cuando falte el retrato de un perfil, resolverlo con tipografía. No asignar una persona ficticia al usuario.
- La portada se carga con prioridad. Los recursos secundarios pueden esperar. Mantener proporciones reservadas, texto alternativo traducido y fondos decorativos fuera de la lectura asistida.

### Movimiento y respuesta

El toque hunde el control, el foco por teclado dibuja un contorno visible y el puntero adelanta la flecha. Entradas de 200–360 ms con un desfase corto para grupos pequeños. Los filtros seleccionados mantienen borde y texto además del color. Las cifras usan el contador existente. Con movimiento reducido se muestra el resultado directamente. Un esqueleto ocupa el mismo sitio que el contenido al cargar. La animación nunca debe bloquear una acción.

## Piloto para aprobación

| Pantalla | Qué se ve hoy | Intervención y prueba |
| --- | --- | --- |
| Inicio tras el preestreno | El texto repite la categoría y las tarjetas compiten con la foto. | Cartel con un titular breve, una silueta y una acción clara de registro. Separar las entradas por tipo de cuenta y comprobar el acceso a Cómo funciona. Mantener la puerta pública de preestreno. |
| Mi Esquina · Resumen | En la cuenta de competición, dos recordatorios empujan la acción del día por debajo de los primeros 812 px. | Fecha, semana compacta y acción de hoy en la primera pantalla. Agrupar indicadores y conservar los avisos con sus botones. Comprobar las dos modalidades, la navegación inferior y el botón flotante. |
| Peleadores | Cuatro perfiles sin foto dejan grandes huecos y el buscador llega tarde. | Una cabecera de velada, búsqueda inmediata y fichas más cortas con iniciales si no hay retrato. Revisar búsqueda, filtros, lista y cuadrícula, también con nombres largos. |

## Resto de pantallas · Propuesta después de la aprobación

| Zona | Tratamiento previsto |
| --- | --- |
| Mi Esquina · Agenda | Semana navegable con sesiones en una línea temporal. Priorizar la próxima cita y distinguir visualmente descanso, plan y sesión terminada. |
| Peso | Último registro y distancia al objetivo en primer plano. Etiqueta legible al tocar un punto, con guía roja y foco de teclado visible. |
| Fuerza | Separar registro, historial y mapa muscular. Destello breve de 320 ms sobre la cifra si el estado actual ya informa de un récord. Diferenciar series y repeticiones con columnas alineadas. |
| Actividad y compartir | Separar volumen semanal, evolución y detalle. La previsualización para compartir debe reproducir el resultado exportado. |
| Nutrición | Progreso del día y comida siguiente por delante de las cifras secundarias. Unidades junto al valor y etiquetas en las barras. |
| Asesor y Ring | En Asesor dar prioridad a la recomendación y su acción. En Ring distinguir fecha del combate y preparación. |
| Temporizador e impresión | Dígitos grandes, contraste de asalto y descanso, controles separados. En plan e informe, fondo de papel y saltos de página cuidados. |
| Directorios de promotoras, gimnasios y marcas | Buscador y filtros consistentes, ubicación y especialidad visibles. Reservar la portada para un único destacado. |
| Perfiles de peleador, promotora y marca | Cabecera identificable incluso sin portada. Poner récord, calendario o catálogo según el tipo de cuenta y mantener a mano el contacto permitido. |
| Oportunidades, eventos y detalle de velada | Dar prioridad a fecha, disciplina, ubicación y acción disponible. Distinguir cierre y convocatoria abierta. Mostrar la búsqueda aunque la lista esté vacía. |
| Panel del peleador | Reducir la portada vacía y destacar el siguiente paso de perfil o competición. Agrupar candidaturas y mensajes. |
| Panel de promotora, gimnasio y representante | Destacar la convocatoria, actividad del club o cartera de perfiles según corresponda. Dar visibilidad secundaria a las cifras agregadas. |
| Panel de marca | Priorizar la campaña o producto activo, con el dorado reservado a elementos destacados. |
| Club y unirse | Próxima sesión, asistencia y accesos al grupo en ese orden. En la invitación, identificar al club y la acción de entrada. |
| Mensajes | Conversaciones compactas, jerarquía clara de autor y hora, campo de escritura accesible con el teclado móvil abierto. |
| Próximamente, Cómo funciona y presentación de Mi Esquina | Usar fotografías con intención editorial. Explicar el beneficio de cada rol y mostrar las funciones reales antes del registro. |
| Noticias y tienda | Diferenciar portada editorial, catálogo y espera. Separar visualmente el caso sin publicaciones de un fallo al cargar. |
| Acceso, registro, altas y edición | Un solo paso destacado, etiquetas persistentes, errores junto al campo y foco claro. Respetar los proveedores de acceso actuales. |
| Administración y estudio de creación | Menos decoración. Tablas legibles, acciones por fila y vista previa del material. |
| Legal, privacidad y página ausente | Columna corta de lectura, títulos escalonados y salida clara a la navegación. |

Las funciones de guardado de borradores, recomendaciones, nuevos ejercicios y avisos automáticos requieren trabajo de datos por separado. Esta propuesta respeta las rutas, las reglas de acceso y el origen de los datos. Antes de extender el estilo, comparar las seis vistas con la versión anterior y aprobar la dirección. Después, repetir capturas, compilación y comprobación de tipos por bloque.

## Fotografía de entrenamiento

Se sirven desde `public/images` en WebP: las tres primeras a 480 y 1200 píxeles de ancho, las cuatro últimas a 860. Todas se distribuyen bajo la [licencia de Unsplash](https://unsplash.com/license).

- [Saco, de i yunmai](https://unsplash.com/photos/man-kicking-the-heavy-bag-Jus9GbnqhYQ)
- [Vendas, de Daniel Lloyd Blunk-Fernández](https://unsplash.com/photos/person-with-white-bandage-on-hand-mRWfY_CgDBw)
- [Barra, de Victor Freitas](https://unsplash.com/photos/man-holding-black-barbell-hOuJYX2K5DA)
- [Peso (`bascula`), de Joachim Schnürle](https://unsplash.com/photos/TLEI9o1HdY4)
- [Agenda (`ring`), de Matthew Payne](https://unsplash.com/photos/4tHbsNGFp18)
- [Actividad (`actividad`), de Semyon Borisov](https://unsplash.com/photos/8brnaLGhCZQ)
- [Nutrición (`plato`), de Valentin](https://unsplash.com/photos/uj9c3fZH9_U)

Para poner una foto detrás de la primera tarjeta de una pantalla: clase `ti-on` en la tarjeta y `<Backdrop image="…" />` como último elemento. El encuadre (`--at`) y el oscurecido (`--veil`) se ajustan en `src/components/app/tiles.css`.

### Referencias de interacción

- [Runna](https://support.runna.com/en/articles/10137793-how-to-use-your-training-calendar) para alternar las vistas sin perder la fecha elegida.
- [Hevy](https://www.hevyapp.com/features/muscle-group-workout-chart/) para leer el trabajo por zonas de un vistazo.
- [MacroFactor](https://help.macrofactorapp.com/en/articles/215-how-to-log-food-in-macrofactor) para acercar el registro al resumen de hoy.
- [WHOOP](https://www.whoop.com/us/en/thelocker/whoop-unveils-the-new-whoop-coach-powered-by-openai/) para organizar las preguntas del asesor alrededor del entrenamiento.
