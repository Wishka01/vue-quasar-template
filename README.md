# Plantilla Vue/Quasar

Base web administrativa preparada con Quasar CLI, Vue, TypeScript y el perfil Vue/Quasar del Agentic Framework, revisión 2. La pantalla **Registros** permite explorar el layout, la tabla, la paginación, los filtros y el archivado con confirmación. Usa datos ficticios en memoria y arranca sin backend.

## Ejecutar

Requisitos declarados en `package.json` y `pnpm-lock.yaml`. Usar Node.js 22.22 o superior y pnpm 11.13.1.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

```sh
pnpm format:check
pnpm typecheck
pnpm build
```

La compilación genera la SPA en `dist/spa`. La navegación usa historial hash para poder servirla en un alojamiento estático.

## Iniciar un producto desde esta plantilla

1. Adoptar la [revisión incluida del perfil Vue/Quasar](.agent-framework/perfiles/perfil-frontend-vue-quasar.md) y actualizar nombre, contexto y tema del producto.
2. Sustituir `src/modules/records/` por los módulos y rutas del producto. Las páginas van en `pages/` y los contratos, servicios y adaptadores en archivos con el nombre del módulo.
3. Reutilizar `BasicTable`, `ModuleListTools`, `TableFiltersDialog`, `BasicSelect`, `BasicTextField`, `AuthPasswordField`, los diálogos y los indicadores de carga de `src/components/`. El layout administrativo está en `src/layouts/MainLayout.vue`.
4. Para un backend del mismo origen, copiar `.env.example` a `.env`, configurar el nombre, elegir el modo `api` y ajustar la ruta pública de la API. El nombre y los modos son configuración pública de compilación.

## Arranque y sesión

El orden está declarado en `quasar.config.ts`.

| Boot | Responsabilidad |
| --- | --- |
| `core` | Valida configuración y compone API, autenticación, cookies, almacenamiento y UI. |
| `components` | Registra componentes comunes de Quasar para la interfaz compartida. |
| `i18n` | Instala las traducciones. |
| `session` | Inicia la restauración cuando se selecciona el modo `api`. |

| Variable | Valor por defecto | Uso |
| --- | --- | --- |
| `VITE_APP_NAME` | `Plantilla Quasar` | Nombre visible en el drawer y en el acceso. |
| `VITE_SESSION_MODE` | `demo` | `demo` muestra el ejemplo público. `api` activa el acceso y la restauración contra el backend del producto. |
| `VITE_API_BASE_PATH` | `/api/v1` | Prefijo de rutas del mismo origen. |

El adaptador de sesión espera `GET /session`, `POST /session` con `email` y `password`, y `DELETE /session` bajo el prefijo configurado. La identidad se devuelve como `{ user: { id, name, email } }`. La consulta devuelve `401` sin sesión. El ingreso usa el código `invalid_credentials` para credenciales rechazadas. El servidor mantiene la sesión en una cookie HttpOnly y aplica sus propias políticas de seguridad, acceso y revocación. Los adaptadores de `cookies` y `storage` del frontend se reservan para preferencias.

## Procedencia y publicación

La estructura de Quasar CLI parte de la plantilla existente. Los componentes compartidos, Core y el layout incorporan los patrones probados en Valeska y adaptados de Ticketera y Tomaestados. La pantalla de ejemplo y sus datos están preparados para esta plantilla. Los componentes y servicios nativos se incorporan al producto cuando corresponda.

El archivo [AGENTS.md](AGENTS.md) declara la revisión adoptada y los documentos son autocontenidos. Una vez publicado el repositorio de GitHub, su URL y una revisión identificada permiten al Framework elegir y recuperar esta base en un alta futura.
