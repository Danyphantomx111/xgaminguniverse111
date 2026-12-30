# XGamingUniverse111 — Portal oficial

Portal oficial de **XGamingUniverse111** para videojuegos, comunidad y redes sociales.

> **No es una tienda de productos físicos.** No hay carrito, pagos ni envíos.

## Ruta del proyecto

```text
/data/data/com.termux/files/home/XGamingUniverse111-Tienda
```

## Qué incluye

### Inicio
- Portada gaming/espacial con hero, gradientes morado/azul/rosa.
- Juegos destacados, novedades, bloque de comunidad y redes sociales.
- Diseño responsive (móvil, tableta, escritorio).

### Videojuegos (`/juegos`)
- Biblioteca de videojuegos (Koi de Medianoche, Project Nova, Neon Rift, Echo Shift).
- Portada, descripción, versión, estado y plataformas.
- Buscador y filtros por estado/etiqueta.
- Botones **JUGAR** / **DESCARGAR** solo cuando existe URL/archivo funcional.
- Koi de Medianoche incluye versión web jugable local (`/juegos/koi-de-medianoche/remaster/index.html`).

### Comunidad (`/comunidad`)
- Registro e inicio de sesión por correo/contraseña.
- Perfil de usuario (nombre, bio, avatar URL).
- Comentarios y calificaciones (1–5) en cada juego.
- Solicitud para publicar videojuegos.
- Moderación desde administración (ocultar/eliminar comentarios, gestionar solicitudes).

### Novedades (`/novedades`)
- Publicaciones de noticias, avances y actualizaciones.
- CRUD desde panel de administración.

### Redes sociales
- Enlaces configurables: YouTube, Facebook, TikTok, Instagram, Discord, X.
- Editables desde administración.

### Administración (`/admin`, protegida)
- Acceso exclusivo para rol `admin`.
- CRUD de videojuegos (incluye imagen/portada, URLs de juego/descarga, visible/destacado).
- CRUD de novedades.
- Gestión de redes sociales y ajustes del portal.
- Gestión de usuarios (rol/estado), comentarios (ocultar/eliminar) y solicitudes.

## Backend / datos

### Modo Supabase (producción real)
- Integración preparada con `@supabase/supabase-js`.
- Variables: `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (ver `.env.example`).
- Esquema SQL + RLS: `supabase/schema.sql`.
- Autenticación real, roles (`profiles.role`), base de datos persistente y políticas RLS.
- **No se usan migraciones destructivas.**

### Modo local de desarrollo (sin credenciales Supabase)
- Si no hay variables Supabase, el portal usa una API local de desarrollo servida por Vite (`/__local_api__`) y persiste en `data/local-db.json` (archivo local, **no localStorage**).
- Sirve para desarrollo/pruebas locales. Para producción real configurar Supabase.
- Usuario admin local de desarrollo (solo modo local): `admin@xgaminguniverse111.local` / `AdminXGU111!`.

## Comandos

```bash
cd /data/data/com.termux/files/home/XGamingUniverse111-Tienda
npm install
npm run dev -- --host 127.0.0.1 --port 4173
```

Build/preview:

```bash
npm run build
npm run preview -- --host 127.0.0.1 --port 4188 --strictPort
```

## Build de producción

Build real ejecutado y exitoso:

```text
vite v6.4.6 building for production...
✓ 114 modules transformed.
dist/index.html                   0.93 kB │ gzip:   0.44 kB
dist/assets/index-D5gaSoV6.css   67.72 kB │ gzip:  13.43 kB
dist/assets/Admin-CLdFo4Ny.js    17.94 kB │ gzip:   4.48 kB
dist/assets/index-70ySfFCU.js   560.23 kB │ gzip: 159.57 kB
✓ built
```

## Pruebas realizadas

### API local (smoke)
- Registro de usuario: OK.
- Login admin local: OK (rol admin).
- Crear comentario: OK.
- Calificar juego: OK.
- Crear solicitud de publicación: OK.
- Consulta admin state: OK.
- Actualizar redes sociales: OK.
- Protección de rol (usuario no admin bloqueado en acción admin): OK.

### UI / rutas (navegador automatizado, Firefox headless)
- `/` inicio: carga OK.
- `/juegos`: carga y muestra 4 juegos.
- `/juegos/koi-de-medianoche`: carga, muestra botón **JUGAR** funcional.
- `/novedades`: carga.
- `/comunidad`: carga.
- `/acceso`: carga formulario.
- Login admin: redirige a `/admin`.
- Admin: pestañas Videojuegos/Novedades/Redes/Comunidad/Usuarios cargan.
- `/perfil`: carga.
- Móvil (390px): capturas de inicio, juegos y detalle sin overflow visible.
- Ruta jugable Koi: `/juegos/koi-de-medianoche/remaster/index.html` responde 200.

## Capturas (todas las secciones)

En `docs/capturas/`:
- `p01-inicio.png`
- `p02-inicio-seccion.png`
- `p03-juegos.png`
- `p04-detalle-koi.png`
- `p05-novedades.png`
- `p06-comunidad.png`
- `p07-acceso.png`
- `p08-admin-juegos.png`
- `p09-admin-novedades.png`
- `p10-admin-redes.png`
- `p11-admin-comunidad.png`
- `p12-admin-usuarios.png`
- `p13-perfil.png`
- `p14-movil-inicio.png`
- `p15-movil-juegos.png`
- `p16-movil-detalle.png`

## Configuraciones externas pendientes

1. **Supabase (recomendado para producción real)**
   - Crear proyecto Supabase.
   - Configurar `.env` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
   - Ejecutar `supabase/schema.sql` en el SQL Editor (revisar antes).
   - Registrar el correo real del propietario y promoverlo a admin:
     ```sql
     update public.profiles set role = 'admin' where email = 'TU_CORREO_REAL@ejemplo.com';
     ```
   - Configurar proveedores de Auth/email según necesidad.
2. **URLs reales de redes sociales** (actualmente placeholders configurables en admin).
3. **Archivos/URLs reales de descarga** para juegos cuando existan builds (APK/ZIP/etc.).
4. **Dominio/hosting** (cuando autorices publicar).
5. **Contenido final** (textos, imágenes, capturas reales de juegos).

## Notas importantes

- No se publicó la página.
- No se modificó DNS.
- No se hicieron migraciones destructivas.
- No se modificaron `FUMADERO-420-MX`, `KOI-DE-MEDIANOCHE` ni el proyecto espacial original.
- No se borró el respaldo verificado.
- Se eliminó el concepto de tienda física (productos/precios/carrito/compras/envíos).
- La contraseña demo anterior fue eliminada como mecanismo de seguridad; el acceso admin usa autenticación por cuenta/rol.
