# Portafolio musical de Y4NDRO

## Publicar en Vercel

1. Descomprime el ZIP. En GitHub abre **y4ndro/Portafolio → Code** y entra a **uploading an existing file** o **Add file → Upload files**.
2. Arrastra el **contenido** de la carpeta descomprimida. En GitHub, el archivo `index.html` debe quedar en el primer nivel junto a `build.mjs`, `vercel.json`, `styles.css`, `portfolio.js`, `assets/` y `audio/`.
3. Pulsa **Commit changes**. En Vercel importa el repositorio como proyecto aparte, con **Other** y **Root Directory** en `./`. Deja los ajustes manuales y las variables de entorno vacíos. La configuración del repositorio indica cómo compilar. Pulsa **Deploy**.

## Agregar música

Descarga de Drive las pistas que quieras publicar y que tengas autorización para compartir. Colócalas en `audio/sección/Género/Artista/Canción.mp3`. El nombre del archivo, sin la extensión, se muestra como título. Usa exactamente las claves de sección:

| Sección | Ruta de ejemplo |
| --- | --- |
| Mix & Master | `audio/mix-master/Rock/Nombre del artista/Título de la canción.mp3` |
| Créditos | `audio/creditos/Latino/Nombre del artista/Título de la canción.mp3` |
| Beat Tape | `audio/beats/Boom bap/Y4NDRO/Título del beat.mp3` |

Los ejemplos solo muestran la estructura. Puedes usar espacios y acentos. Escribe cada género de manera consistente para agruparlo. Se aceptan MP3, M4A, OGG y WAV. MP3 suele ser más ligero para la web. Si usas la web de GitHub, arrastra la carpeta `audio` desde la raíz del repositorio y comprueba que se conservaron las subcarpetas antes de confirmar. Los cambios confirmados en la rama de producción se incorporan con el siguiente despliegue de Vercel. El catálogo se genera a partir de las rutas, así que no tienes que editar una lista de canciones.

Para probar en tu equipo, ejecuta `node build.mjs` y sirve la carpeta `public` con un servidor estático.
