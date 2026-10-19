# Mi Esquina y directorios · octubre 2026

## Experiencia diaria

- Cabecera fotográfica propia con accesos a Registrar y Mi día.
- Semana interactiva: selección accesible de los siete días, resumen de bloques, sesiones registradas y apertura del día exacto en la agenda.
- Días activos separados de sesiones; minutos reales, sin el anterior objetivo fijo de cuatro entrenos. Se excluyen registros futuros y los sets de fuerza cuentan como una sesión por día.
- El resumen de peso/nutrición se refresca tras un registro rápido y elimina datos obsoletos cuando ya no hay resultados. Tarjetas estables para no reiniciar sus animaciones al abrir un diálogo.
- Los fallos de lectura de agua/peso no se convierten en escrituras basadas en un cero ficticio. Se impiden dobles pulsaciones de agua mientras se guarda, con reversión visual ante error. Esto no sustituye una futura operación atómica en servidor para escrituras simultáneas desde varios dispositivos.
- Se conservan las secciones de competición y afición, el orden semana→siguiente acción y todas las entradas de navegación móvil.

## Entrenadores y marcas

- Club y entrenador independiente: agenda del día o de los próximos siete días con las sesiones reales del grupo y acceso al plan de la semana elegida; estados vacíos y errores recuperables.
- Directorio de marcas: fotografía editorial propia, cabeceras accesibles, portada con la imagen de un producto/servicio de cada marca cuando existe. Sin inventar fotos de productos, avales ni patrocinadores.
- Nombre y precio de los productos visibles sin hover, imágenes de catálogo diferidas y fichas de peleadores como enlaces nativos navegables con teclado.

## Imágenes

Generadas con la herramienta integrada de la habilidad imagegen. Originales conservados; optimizadas a WebP 1200×800. Uso decorativo, sin marcas ni identidades reales.

- public/images/corner-editorial.webp: cabecera de Mi Esquina y del espacio de entrenadores.
- public/images/brands-editorial.webp: cabecera del directorio de marcas.

### Prompt: esquina

Use case: photorealistic-natural. Asset type: wide editorial website header for Rankd, a premium combat-sports training dashboard. Create a realistic quiet boxing gym corner before training: worn black leather boxing gloves and neatly rolled red hand wraps on a dark wooden bench on the right, a hint of ring ropes and heavy bag softly out of focus behind. Wide landscape 3:2 image. Composition: objects mostly right half; left half dark charcoal negative space for white UI text (do not draw any text). Low-key natural side lighting, authentic fine texture, restrained red accents, luxurious editorial sports photography without glossy CGI. No people, no brand logos, no lettering, no watermarks. Deliver a single image.

### Prompt: marcas

Use case: product-mockup. Asset type: premium editorial cover for a combat-sports brands and equipment directory, decorative only. Create a cinematic studio photograph of unbranded boxing equipment arranged in a considered still life on charcoal plinths: one pair of matte black leather boxing gloves, a tightly rolled warm off-white hand wrap, a dark small gym bag. True believable material, fine leather grain and stitching. Wide landscape 3:2 composition, arrangement concentrated on the right side, uncluttered deep charcoal left half for website text (do not draw any text). Warm restrained bronze sidelight, dark luxury sports editorial mood, soft shadows, no people, no logos, no lettering, no watermark. Single image.

## Validación y límites

Pruebas automatizadas: recuperación de chunks, service worker, fechas/rachas/semanas, agrupación de fuerza, exclusión de registros futuros y fallos de lectura antes de guardar. TypeScript, ESLint y compilación de producción.

No se ha desplegado, modificado el esquema remoto ni guardado formularios de entrenamiento en las cuentas de demostración. El bundle principal sigue por encima de 500 kB: la división por secciones de Mi Esquina reduce la carga inicial del panel, pero queda una optimización general de dependencias. La revisión visual de estas áreas no equivale a una auditoría completa del backend o de todos los flujos de negocio.

Revisión visual realizada en escritorio y a 390 px: competición, afición, entrenador del club, selección sábado→agenda, registro rápido, búsqueda vacía y recuperación del directorio. Los datos demo son antiguos; se verificaron estados vacíos reales sin crear sesiones. Los filtros de marcas dejan de fijarse en móvil para no tapar el catálogo. La portada y el menú dan acceso al espacio de cada rol con sesión iniciada.
