# Revisión de diseño e infraestructura · 9 octubre 2026

## Aplicación revisada

React 19, TypeScript, Vite, Tailwind, Supabase e i18next. Funciones API alojadas en Vercel. PWA para preparación y seguimiento de peleadores, con perfiles de marcas, promotoras, gimnasios y entrenadores. El repositorio real está en Documents/GitHub/rankd.

## Cambios implementados

- Tokens compartidos con alias compatibles: Inter para producto, Bebas para editorial/cifras y Barlow para etiquetas. Mejora del contraste de texto secundario.
- Portada fotográfica, CTA claro y entradas funcionales a peleadores, promotoras y marcas.
- Navegación pública adaptable con estado actual, avatar real, menú accesible y enlace para saltar al contenido.
- Cabecera compartida en eventos, marcas y promotoras. Barra de filtros de marcas deja espacio para la navegación fija y mantiene el tema oscuro.
- Cabecera personal de Mi Esquina y controles compartidos de sus secciones. Se preservan el orden del resumen y la barra móvil completa.
- Cabeceras de los tres dashboards coherentes. Se corrige la regla que convertía un fondo absoluto de 340 px en contenido normal, creando un gran vacío.
- Diálogo nativo compartido por Modal, BottomSheet y el menú Más: foco, Escape, restauración del foco, clic en fondo y scroll bloqueado incluso con diálogos anidados.
- Input transmite required y combina descripciones accesibles. Login utiliza campos etiquetados, autocompletado y botón de contraseña con nombre accesible.
- Carga diferida de ocho secciones de Mi Esquina. La navegación permanece montada durante la carga.
- Pantalla de recuperación ante errores de renderizado/carga. Recarga automática limitada ante cambios de versión, sin bucles cuando falta red o almacenamiento.
- Service worker con página offline realmente almacenada, sin cachear contenido privado ni API. Limpieza limitada a cachés de Rankd.
- CI reproducible con npm ci, tipos, lint, pruebas de regresión y compilación. Cabecera de caché del service worker y política de referrer.
- Catálogo /design-system solo en desarrollo, con datos ficticios para probar formularios y diálogos.

## Límites y trabajo posterior

Esta intervención mejora componentes compartidos y pantallas principales; no constituye una reescritura completa de cada formulario y flujo. Persisten estilos inline y componentes legacy en áreas profundas. La auditoría no verifica exhaustivamente las políticas RLS desplegadas, pagos, correo ni los proveedores de IA. No se han ejecutado migraciones, modificado datos de usuarios ni desplegado cambios.

Antes de publicar, revisar los flujos de los ocho roles, documentos, mensajes, generación de planes y guardado sobre un entorno de pruebas separado. Conviene extraer módulos de dominio de las páginas grandes y generar tipos de base de datos desde un esquema autorizado; hacerlo sin conocer las políticas desplegadas sería una migración especulativa.

## Validación

Ejecutar npm run check. Las pruebas cubren recuperación de chunks, caché offline, limpieza de cachés ajenas y exclusión de API/escrituras. Verificar visualmente en 390 px y escritorio, con las cuentas demo documentadas en ACCESO_DEMO.md; no guardar formularios reales durante la revisión visual. El catálogo permite comprobar diálogos anidados y formularios sin efectos externos.
