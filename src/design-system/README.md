# RANKD · Sistema de diseño

La interfaz de producto usa Inter; Bebas Neue se reserva para la portada y las cifras, y Barlow Condensed para etiquetas. Negro, rojo y oro mantienen la identidad.

## Fuente de verdad

- tokens.css: superficies, texto, tipografía, espaciado y estados.
- product.css: cabeceras de directorio, navegación, diálogos y superficies compartidas.
- refinement.css: portada editorial y recorridos de referencia; las reglas se limitan a sus componentes.
- Los tokens antiguos de src/index.css apuntan a los canónicos. Quedan estilos locales por migrar.

## Componentes existentes

Button, Card, Input (incluido textarea), Badge, EmptyState, StateBanner, Modal, Sheet y DirectoryHeader se exportan desde @/design-system.

BottomSheet es un adaptador de Modal para preservar sus consumidores. Los diálogos usan la capa superior nativa del navegador: mantienen el foco, vuelven al botón de origen al cerrar y admiten diálogos anidados. Escape cierra el diálogo superior; el fondo cierra salvo closeOnOverlay={false}. El área desplazable y el pie respetan el espacio seguro móvil.

DirectoryHeader se utiliza en marcas, eventos y promotoras. Los datos, filtros y tarjetas especializados siguen perteneciendo a cada página.

## Catálogo y validación

/design-system está disponible exclusivamente con el servidor de desarrollo. Muestra datos ficticios y permite probar variantes, formulario obligatorio y diálogos anidados. No se incluye en producción y no permite entrar en áreas privadas.

npm run check ejecuta tipos, lint, pruebas y compilación. Revisar además 390 px, 768 px y escritorio, navegación por teclado y los roles afectados. Para las cuentas de prueba existentes, consultar ACCESO_DEMO.md.

## Migración

No crear primitivas que aún no se necesitan. SnapshotCard, Hub y DirectoryLayout no existen todavía; no importarlos. Preservar las decisiones de producto documentadas: orden del resumen y acceso directo a todas las secciones de Mi Esquina en móvil. El texto nuevo de producto pertenece a i18n (es/en).

## Primera fase de refinamiento

WorkspaceIntro unifica la cabecera de Mi Esquina y el espacio del entrenador con contenido y acciones específicos. El logo actual se conserva. Los textos nuevos viven en refinement.ts, en español e inglés.

El directorio abre sin filtros automáticos de ubicación. El país del perfil solo se ofrece como sugerencia; no se consulta un servicio de localización. Los errores de lectura tienen reintento y se distinguen de las búsquedas sin resultados.
