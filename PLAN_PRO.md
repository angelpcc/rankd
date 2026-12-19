# PLAN PRO · Rankd

Auditoría del 16-12-2026, hecha con las 8 cuentas demo a 375 px de ancho
(móvil), más búsquedas en el código. Rama: `claude/mejoras-pro`.

**Cómo leerlo**

- **Gravedad**: 🔴 rojo = rompe algo o confunde mucho · 🟡 amarillo = se nota
  y resta nivel · 🟢 verde = detalle.
- **Esfuerzo**: S = rato corto · M = medio día · L = días.
- **Riesgo**: lo probable que es romper otra cosa al arreglarlo.
- **Estado**: ✅ hecho y verificado con captura · ⏳ pendiente · 👤 lo tienes
  que hacer o decidir tú.

---

## 🔴 Rojo

| # | Qué pasa | Dónde | Esf. | Riesgo | Estado |
|---|---|---|---|---|---|
| R1 | **Nadie podía entrar.** Supabase había pausado el proyecto por falta de uso. | Supabase (servidor) | — | — | ✅ lo reactivaste tú |
| R2 | El login decía "Email o contraseña incorrectos" aunque el problema fuera que el servidor no respondía. | `/auth` | S | Bajo | ✅ Fase 1 |
| R3 | La app instalada en el móvil se quedaba en "Próximamente" sin salida al cerrarse la sesión. | Icono de la app, `PublicGate` | S | Bajo | ✅ Fase 1 |
| R4 | **Que no vuelva a dormirse.** Si nadie usa la app en unos días, Supabase la pausa otra vez y vuelve R1. Solución: un aviso automático diario de Vercel a la base de datos. | `vercel.json` + `api/` | S | Bajo | ✅ Lote 1 (probado en local; Vercel lo activa al publicar en main) |
| R5 | En el panel del competidor, la tarjeta principal tiene un hueco vacío de unos 340 px. Un brillo decorativo ocupa sitio en vez de quedarse detrás. | `/dashboard/fighter` → Inicio | S | Bajo | ✅ Lote 1 |
| R6 | En Peso pone "-77 días para el pesaje", en rojo, cuando la fecha del pesaje ya pasó. | Mi Esquina → Peso | S | Bajo | ✅ Lote 1 |
| R7 | **Aparece "IA" en textos que ve el usuario.** Por ejemplo "Coach IA" en la portada y en la página pública de Mi Esquina, "Pedir a la IA" en el temporizador y "Falta la clave de IA" en el Asesor. | Portada, `/esquina`, temporizador, Asesor, importar plan, panel admin y Creator Studio | S | Bajo | ✅ Lote 1 |
| R8 | Si falla la conexión, los directorios públicos dicen "no hay peleadores/eventos/marcas" como si estuvieran vacíos, en vez de "no se ha podido cargar · Reintentar". | `/fighters`, `/eventos`, `/brands`, `/promotoras` | M | Bajo | ✅ Lote 1 |
| R10 | **Privacidad: los peleadores ocultos seguían apareciendo a marcas y promotoras.** El botón "Ocultar" del panel solo los quitaba del directorio público. En los buscadores de talento de marcas y promotoras salían igual (55 en vez de 50). Encontrado durante el Lote 4. | Panel marca → Descubrir talento, panel organización → Buscar peleadores | S | Bajo | ✅ Lote 4 |
| R9 | **Faltan 6 migraciones en la base de datos.** Sin ellas, varias funciones no guardan: la marca del material (0034), la hora del pesaje (0035), las fotos del plan del entrenador (0037), los alimentos habituales (0039), los días y el músculo de las rutinas (0040) y el objetivo de calorías diario (0059). | Supabase | S | Bajo | 👤 ver lista al final |

## 🟡 Amarillo

| # | Qué pasa | Dónde | Esf. | Riesgo | Estado |
|---|---|---|---|---|---|
| A1 | Las iniciales copian la comilla del apodo. Con Marco "El Toro" Ruiz sale **M"**. Pasa en 18 sitios. | Paneles, directorios, mensajes | S | Bajo | ✅ Lote 2 |
| A2 | Oportunidades del competidor: sale "boxing" y "professional" en inglés, sin espacios ("perfil:boxing· Ligero"). | `/dashboard/fighter` → Oportunidades | S | Bajo | ✅ Lote 2 |
| A3 | "1 ALUMNOS" (no usa el singular). | `/club` → Resumen | S | Bajo | ✅ Lote 2 |
| A4 | El gimnasio ve "HOLA, CLUB": coge la primera palabra de "Club Boxeo Atlas". | `/club` con cuenta de gimnasio | S | Bajo | ✅ Lote 2 |
| A5 | Con la bandeja vacía, el club dice "aparecerán cuando aceptes una oportunidad", que no tiene sentido para un entrenador. | `/club` → Mensajes | S | Bajo | ✅ Lote 2 |
| A6 | El aviso "Lleva RANKD en tu móvil" tapa la barra de navegación de abajo. También sale en la pantalla de login. | Todas las pantallas con barra inferior | S | Bajo | ✅ Lote 3 |
| A7 | La pestaña del navegador conserva el título de la página anterior. Por ejemplo, el error 404 se llama "Mi Esquina — Tu diario…". Lo mismo pasa en login, paneles y legales. | 404, `/auth`, `/dashboard`, legales | S | Bajo | ✅ Lote 3 |
| A8 | "Tu perfil está al 0%" en Ajustes del competidor, con el perfil relleno. Se refiere al perfil **físico** (altura, peso…). | `/dashboard/fighter` → Ajustes, Mi Esquina | S | Bajo | ✅ Lote 3 |
| A9 | Peso: dice "Aún no hay suficientes datos para la gráfica" con varios pesajes en el historial. Están fuera del periodo elegido, pero el mensaje no lo explica. | Mi Esquina → Peso | S | Bajo | ✅ Lote 3 |
| A10 | El gimnasio ve la cifra "0 eventos publicados", aunque su panel no tiene sección de eventos. Y la página pública de eventos le invitaba a "publicar sus eventos" con un botón que llevaba a un panel sin esa sección. Ahora ve "Mensajes sin leer" y no le sale la invitación. **Decide:** ¿deben poder publicar eventos los gimnasios? | `/dashboard/org` (gimnasio) | S | Bajo | ✅ Lote 4 |
| A11 | 11 botones solo de icono (cerrar, borrar…) y el enlace a Instagram no tienen nombre para lectores de pantalla. | 9 archivos | S | Bajo | ✅ Lote 4 |
| A12 | **Lentitud en la primera carga.** El archivo principal pesa 887 KB porque lleva todos los textos en español **y** en inglés. Cargar solo el idioma activo lo aligera mucho. | Carga inicial | M | Medio | ✅ Lote 5 (JS de la primera carga: 894 KB → 676 KB; comprimido 276 → 209 KB) |
| A13 | Los datos demo llevan 99 días parados: los paneles demo dicen "Llevas 99 días sin registrar nada". La promotora no tiene ni un evento y el entrenador por su cuenta se llama "Prueba Entrenador". | Cuentas demo | S | Bajo | 👤 volver a ejecutar `node scripts/seed-demo-accounts.mjs` |
| A14 | La **Tienda** aparece en el menú principal con "En preparación". | `/tienda` | — | — | 👤 decide: ¿la dejamos o la quitamos del menú hasta que tenga productos? |
| A16 | El directorio de peleadores filtra solo por el país de tu conexión. Si no hay peleadores de ese país, el visitante ve "Sin resultados" (comprobado desde una conexión alemana). | `/fighters` | S | Bajo | ✅ Lote 3 |
| A15 | Decimales mezclados: "66.2 kg" junto a "63,5 kg". | Mi Esquina → Peso | S | Bajo | ✅ Lote 4 |

## 🟢 Verde

| # | Qué pasa | Dónde | Esf. | Riesgo | Estado |
|---|---|---|---|---|---|
| V1 | Etiquetas cortadas en la barra inferior ("Oportunida…", "Buscar Pel…"). Es diseño, así que se lo dejo a **Codex**. | `/dashboard/org` | — | — | 👤 Codex |
| V2 | La portada tiene dos títulos principales (h1). A Google le gusta que haya uno. | `/` | S | Bajo | ✅ Lote 4 |
| V3 | La verificación de marca se llama "Premium" y suena a pago en una plataforma gratuita. | `/dashboard/brand` | S | Bajo | 👤 decide nombre |
| V4 | Los textos legales mencionan "IA" y "proveedor de IA (Anthropic)". Por transparencia legal, **no los cambio sin tu visto bueno**. | `/terms`, `/privacy` | S | — | 👤 decide |
| V5 | El directorio dice "50 peleadores" y la búsqueda de marcas "55 atletas". La diferencia era R10. | `/fighters`, panel marca | S | Bajo | ✅ Lote 4 (ver R10) |

## Lo que está bien (comprobado)

- Sin errores en la consola en los paneles recorridos.
- Español e inglés tienen exactamente las mismas 4.935 frases. No falta ninguna traducción.
- Todas las pantallas con datos muestran esqueleto de carga, no pantalla en blanco.
- No quedan mensajes de depuración ni ventanas `alert()` en el código.
- Las 8 cuentas demo entran y cada una llega a su pantalla correcta.

---

## Orden de trabajo (lotes de máx. 5)

1. **Lote 1 · rojos:** R4, R5, R6, R7, R8
2. **Lote 2 · amarillos de texto:** A1, A2, A3, A4, A5
3. **Lote 3 · amarillos de pantalla:** A6, A7, A8, A9, A16
4. **Lote 4:** A10, A11, A15, V2, R10 (+V5)
5. **Lote 5 · rendimiento:** A12 (lo dejo para el final porque es el de más riesgo)

## Migraciones pendientes (las aplicas tú en Supabase → SQL Editor)

Comprobado hoy, una por una, contra la base real. Todas las demás (0001-0059)
ya están aplicadas.

1. `supabase/migrations/0034_gear_brand.sql`
2. `supabase/migrations/0035_weight_recorded_at.sql`
3. `supabase/migrations/0037_trainer_plan_photos.sql`
4. `supabase/migrations/0039_common_foods.sql`
5. `supabase/migrations/0040_routine_schedule.sql`
6. `supabase/migrations/0059_daily_kcal_target.sql`

Ábrelas en orden, copia su contenido en el SQL Editor y pulsa **Run**.
