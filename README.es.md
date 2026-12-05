# Localización de nombres de buques de GameModels3D

[简体中文](README.md) | [繁體中文](README.zh-TW.md) | [English](README.en.md) | [Deutsch](README.de.md) | **Español** | [日本語](README.ja.md)

Proporciona los nombres oficiales del cliente del juego para las ramas World of Warships y Mir Korabley de [gamemodels3d.com](https://gamemodels3d.com/), corrigiendo los nombres incorrectos o ausentes que muestra el sitio.

| Antes | Después |
| --- | --- |
| ![Lista de Mir Korabley antes de la corrección](docs/screenshots/mk-raiju-before.png) | ![Lista de Mir Korabley después de la corrección](docs/screenshots/mk-raiju-after.png) |

## Funciones

- World of Warships y la rama del servidor CN: en la interfaz en chino simplificado, sustituye los nombres armonizados del servidor CN de los buques japoneses y panasiáticos (`鲸` → `大和`, `沈安` → `沈阳`).
- Mir Korabley: corrige los nombres tomados por error de World of Warships para los índices de buques de Lesta (`Tōgasa G` → `HND Raijū`) y completa los nombres que el sitio no traduce.
- Nombres de Mir Korabley en chino simplificado, chino tradicional, inglés, alemán, español y japonés, según el idioma de la interfaz del sitio.
- Cubre listas de buques, fichas de vehículos, registro de cambios y la búsqueda del sitio; los nombres siguen siendo correctos tras volver a renderizar el visor 3D.

## Instalación

### Userscript

1. Instala Tampermonkey o Violentmonkey.
2. Arrastra `dist/g3d-wows-zh.user.js` al navegador, o crea un script nuevo y pega su contenido.

### Extensión de Chrome

1. Abre `chrome://extensions/` y activa el modo de desarrollador.
2. Pulsa «Cargar descomprimida» y selecciona `dist/extension/`.
3. Requiere Chrome 111 o posterior.

Todos los nombres están incluidos en el script; el plugin no realiza peticiones a terceros en tiempo de ejecución y solo necesita que gamemodels3d.com sea accesible. En China continental se puede instalar sin conexión desde un archivo local, sin Chrome Web Store ni Greasy Fork.

## Alcance

- Ramas: `/games/worldofwarships/`, `/games/mirkorabley/` (incluidas sus subramas `/test`) y `/games/wows_china/`
- El idioma de los nombres sigue al idioma de la interfaz: World of Warships y la rama del servidor CN solo corrigen los nombres japoneses y panasiáticos en la interfaz en chino simplificado; Mir Korabley usa el idioma correspondiente para chino simplificado, chino tradicional, inglés, alemán, español y japonés, y recurre al inglés para otros idiomas de interfaz
- Otros juegos no se modifican

## Limitaciones conocidas

- Solo se corrigen los nombres; otros datos mostrados con un índice de buque incorrecto (descripciones, modelos, etc.) no se modifican.
- Los buques que faltan en la instantánea de datos incluida conservan el nombre que muestra el sitio.
- Sin afiliación con gamemodels3d.com, Wargaming, Lesta Studio ni LocalizedKorabli.

## Licencia

Publicado bajo [CC BY-NC-SA 4.0](LICENSE). Las fuentes de los nombres y la atribución están en [NOTICE.md](NOTICE.md).

## Desarrollo

Consulta [CONTRIBUTING.md](CONTRIBUTING.md) para compilar, probar y actualizar los datos.
