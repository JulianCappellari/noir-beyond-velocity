# Claude Code · contrato de integración

## Entrada

Serví `public/assets/noir/` como `/assets/noir/`. El [índice JSON](../../public/assets/noir/media.json) es la fuente de rutas, medidas, pesos, tiempos y variantes. `chapters` contiene rutas relativas a `baseUrl`. `assets` se indexa por esas rutas relativas y aporta `url` listo para usar. Los originales están en `production/noir/`, fuera de la raíz pública. El [manifiesto](ASSET_MANIFEST.md) tiene el inventario completo.

## Escenas y medios

| Capítulo | Medio de entrada y ángulo | Movimiento y empalme | Alternativa estable |
|---|---|---|---|
| 01 · The Awakening | `hero/awakening-desktop.webp` o `mobile/awakening.webp`, tres cuartos delantero izquierdo y cámara baja | `video/awakening.mp4` o `video/awakening-mobile.mp4`, 5 s. El encuadre queda fijo mientras barren los reflejos y encienden los faros. Al terminar, cortar al mismo detalle de tres barras | Hero revelado. `hero/awakening-poster.webp` es la versión ligera |
| 02 · Sculpted by Speed | `exterior/profile.webp`, perfil izquierdo perpendicular | Faro → toma lateral → freno y rueda → difusor. Usar cortes por dirección de luz, con pausa suficiente para leer cada macro | Galería con `details/headlight-macro.webp`, `aero-macro.webp`, `wheel-macro.webp` y `diffuser-macro.webp` |
| 03 · Unleash Performance | `performance/night-circuit.webp` o `mobile/performance.webp`, tres cuartos delantero bajo en circuito mojado | `video/night-circuit.mp4` o su variante vertical, 4 s. Empalmar por el eje delantero desde la rueda. El movimiento de pista es una composición óptica de una placa de seguimiento | `performance/night-poster.webp` o versión móvil |
| 04 · The Cockpit | `cockpit/cabin.webp` o `mobile/cockpit.webp`, vista oblicua desde el vano izquierdo | Cortar de la luz roja de pista a la línea interior. Alternar cabina, volante, instrumentos, mandos y asiento | Placas `cockpit/*.webp`, con controles fuera del área de la foto |
| 05 · Engineered to Perfection | `engineering/technical-profile.svg`, perfil ortogonal conceptual | Pasar de la línea de luz a la línea de cotas. Activar diagramas mediante controles; mantener el texto de las especificaciones como contenido accesible | `aero-flow.svg`, `architecture-study.svg` y tomas ortogonales en `engineering/` |
| 06 · Configure Your NOIR | `configurator/front-three/obsidian-forged.webp` | Cambio de imagen por selección confirmada. Conservar el fotograma previo hasta terminar la descarga. Cerrar con el selector en tres cuartos trasero si el usuario elige ese ángulo | Imagen inicial fija con la ficha de acabado |
| 07 · The Final Statement | `exterior/final-statement.webp` o `mobile/final-statement.webp`, tres cuartos trasero izquierdo | `video/final-statement.mp4` o su variante vertical, 4 s. Retroceso de cámara y caída de clave. Sostener la firma roja para el cierre | `video/final-statement-poster.webp` o versión móvil |

Las medidas de cámara, porcentajes de márgenes y color de texto están en [dirección artística](ART_DIRECTION.md). Los offsets de cámara son elecciones de encuadre, sin metadatos de sensores reales.

## Video, secuencias y selección responsive

- Los seis MP4 son H.264, YUV 4:2:0, 24 fps, 1440 × 810 horizontal y 720 × 960 vertical. Los MP4 son silenciosos. Activar inline y muted. Ofrecer pausa si el medio sigue en movimiento y limitar la descarga a un formato por capítulo.
- El hero de entrada estable es el de LCP. Usar 1600w, 1280w y 960w horizontal. En móvil usar 864w o 432w, con razón 3:4. En un contenedor más alto que 3:4, preservar el vehículo con encuadre contenido y extender el fondo oscuro. Reservar el espacio por la relación de aspecto. Priorizar solamente la imagen LCP y diferir las galerías y clips de capítulos inferiores.
- Las versiones móviles de hero y cierre son placas de retrato aprobadas. Los videos verticales se reencuadraron desde los PNG horizontales para preservar la continuidad dentro del clip. Para una transición sin salto perceptible, usar `mobileMotionPoster` con el video vertical, o sostener la salida del video en su propio fotograma final.
- Los posters de reproducción con encuadre coincidente están en `motionPoster` y `mobileMotionPoster` del índice. Para activar la apertura desde la silueta, usar `sequences/awakening/key-000-silhouette.webp` o `mobile/awakening-motion-silhouette.webp`. Para reduced motion y sin JavaScript usar el hero revelado.
- El hero tiene 31 WebP de scrub en `awakeningScrub`, 704 × 396. Los índices representan el fotograma original, con `timeSeconds` en una escala de 24 fps. Elegir el tiempo más cercano al progreso, saturar el último avance en 119/24 s y priorizar el poster hasta tener el tramo visible. Precargar un entorno corto del índice activo. El MP4 es la alternativa para reproducción lineal y no requiere descargar la secuencia.
- Puntos de montaje de apertura en /24 s. 000 silueta, 022 canto, 048 encendido, 067 barrido, 089 carrocería, 119 revelado. La pista tiene 000 entrada, 032 ápice, 063 seguimiento y 095 salida. El cierre tiene 000 entrada, 047 firma y 095 salida.
- Para móvil, elegir el asset de orientación antes de empezar a descargar el MP4. En galerías y diagramas se comparte el asset por diseño y se usa ancho fluido. Para navegación, conservar scroll nativo, foco visible y activación por teclado. El contrato no fija librería de animación.

## Matriz del configurador

Son 18 imágenes del mismo modelo. Mantener un estado `angle`, `paint` y `wheel`. Cada valor pertenece a los arrays de `configurator` del índice. Resolver `configurator/{angle}/{paint}-{wheel}.webp`. Todos los valores existen, comparten 836 × 470 y tienen fondo uniforme por ángulo.

| Control | Values | Etiquetas sugeridas |
|---|---|---|
| Ángulo | `front-three`, `side`, `rear-three` | Delantera 3/4, perfil izquierdo, trasera 3/4 |
| Pintura | `obsidian`, `titanium`, `crimson` | Obsidian Graphite, Satin Titanium, Deep Crimson |
| Llantas | `forged`, `machined` | Grafito forjado, titanio mecanizado |

Las pinturas utilizan un mapa de paneles. Las llantas comparten sus cinco brazos y cambian de acabado. Los PNG de máscara, en escala de grises y con resolución idéntica a la imagen, se listan como `{angle}-paint.png` y `{angle}-rims.png`. El render de cara al usuario es el WebP final. Para cambio de ángulo usar botones de pasos discretos, aptos para teclado y touch. El fondo ya viene incorporado a cada placa.

## Estados de entrega

| Estado | Significado y alcance |
|---|---|
| FINAL | Medios de `public/assets/noir/` indexados y listos para que Claude los integre en el formato explicado |
| DRAFT | Ningún medio de campaña publicado con este estado. Las cotas, el flujo y el despiece ilustran el concepto ficticio en sus propias láminas |
| PLACEHOLDER | Ninguno publicado |
| BLOCKED | Malla maestra y GLB utilizables, simulación CFD y rodaje/generación de video con movimiento físico 3D, por capacidades de producción disponibles. El paquete usa fotografía generativa referenciada y composición local |
| NOT_RUN | Integración, navegador responsive de la futura landing, teclado, reduced motion y Core Web Vitals sobre la aplicación |

Los videos conservan la geometría al componer cada plano sobre su placa fija y no introducen interpolación generativa de ruedas. El configurador tiene tres puntos de vista discretos. Los renders ortográficos y el despiece se usan como representación conceptual. Mantener visible el carácter ficticio de las especificaciones.

## Reconstrucción local

Ejecutar desde la raíz, con Python 3.12, Pillow, NumPy, SciPy y FFmpeg/FFprobe 9 en PATH:

```powershell
python production/noir/tools/prepare_stills.py all
python production/noir/tools/prepare_graphics.py
python production/noir/tools/render_motion.py all
python production/noir/tools/build_manifest.py
```

La reconstrucción trabaja desde los PNG ya entregados. Los de generación original quedan en `production/noir/sources/` y `production/noir/masters/`. Conservá la carpeta de producción cuando prepares un archivo de trabajo y serví únicamente los derivados públicos.

## Pesos de entrada medidos

| Medio | Dimensiones | Bytes |
|---|---:|---:|
| Hero horizontal | 1600 × 900 | 67.520 |
| Hero móvil | 864 × 1152 | 29.230 |
| Hero móvil ligero | 432 × 576 | 7.990 |
| Pista horizontal | 1600 × 900 | 75.028 |
| Cabina | 1440 × 810 | 85.096 |
| Cierre móvil | 864 × 1152 | 24.962 |
| Apertura MP4, horizontal / vertical | 1440 × 810 / 720 × 960 | 1.123.222 / 288.849 |
| Pista MP4, horizontal / vertical | 1440 × 810 / 720 × 960 | 1.170.737 / 363.548 |
| Cierre MP4, horizontal / vertical | 1440 × 810 / 720 × 960 | 1.153.776 / 315.702 |

El peso de cada variante y poster se puede leer desde el manifiesto. Los pesos son del archivo en disco.
