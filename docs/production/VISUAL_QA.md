# NOIR NØ1 · revisión de producción

## Control de identidad estática — PASS

Se examinó la placa maestra de cuatro ángulos antes de generar publicidad. En la [hoja de contacto final](../../production/noir/review/CONTACT_SHEET.jpg) se confrontaron las siete escenas con la referencia. La silueta de cabina en lágrima, los hombros, el canal lateral y las tres barras de cada óptica conservan la lectura de un solo vehículo. En rueda y difusor se revisaron arcos, pinza, superficies y sombras de contacto. Los controles de cabina mantienen la misma consola estrecha, dos radios y línea roja. Las escenas cambian de foco mediante frontal, perfil, rueda, luz, entorno de pista, cockpit y lámina técnica. El hero y el cierre verticales recibieron encuadres específicos con espacio para los textos.

Límite de fidelidad observado: las placas independientes pueden diferir en el grano, la caída de los reflejos y el detalle pequeño de uniones. La continuidad visual es de fotografía conceptual, con variaciones de cámara e iluminación. Las vistas maestras y ortogonales son referencias visuales. La identificación de la malla, cotas mecánicas reales y validación de aerodinámica están BLOCKED para el paquete actual.

## Control de movimiento y decodificación — PASS

[Contacto de fotogramas decodificados](../../production/noir/review/motion-review.jpg). `review_media.py` decodificó los seis MP4 mediante FFmpeg y extrajo el inicio, medio y último fotograma de cada archivo. FFprobe confirmó 24 fps, H.264 y 120 fotogramas para cada apertura o 96 para cada toma de pista y cierre. No hay pista de audio.

| Escena | Evidencia al revisar los fotogramas |
|---|---|
| Apertura | El borde superior se insinúa primero. Un barrido lateral forma zonas de luz y las ópticas toman intensidad antes de alcanzar el poster del último tramo. Las ruedas permanecen fijas. |
| Pista | La cámara se acerca mientras varían los reflejos bajos. El movimiento es una composición 2.5D sobre una placa que incorpora blur fotográfico. El giro de ruedas y el desplazamiento del coche en una escena tridimensional están fuera de esta técnica. |
| Cierre | El encuadre retrocede y baja la clave, manteniendo la firma roja y el reflejo de suelo. La figura y el número de aletas permanecen estables. |

La geometría se conserva a lo largo de cada clip por el método de composición. El ritmo y la visibilidad dentro de la página dependen de la implementación. UI superpuesta, fluidez de render en dispositivo, teclado, reduced motion y Web Vitals quedaron NOT_RUN.

## Control del configurador — PASS

[Contacto de 18 variantes](../../production/noir/review/config-review.jpg). Las pinturas se distinguen con el fondo y el encuadre idénticos para cada ángulo. Se incrementó el contraste de las caras mecanizadas de la llanta para que el cambio sea visible incluso en el perfil. Se recortó un píxel de la altura de la placa de configuración trasera para que todas midan 836 × 470. La prueba compara diferencias de píxeles dentro y fuera de la máscara de pintura y comprueba cambios de intensidad en las máscaras de llanta. Se verificaron tres ángulos × tres pinturas × dos acabados.

## Control de inventario y entrega — PASS

`build_manifest.py` abrió cada WebP y PNG, comprobó los SVG, leyó metadatos de los MP4, verificó las rutas de los siete capítulos, las fuentes, la matriz del configurador y el orden exacto de los 31 fotogramas del scrub. Se generaron hash SHA-256 y peso para los 123 medios. La huella combinada es de 7.447.761 bytes, más el índice. El hero principal pesa 67.520 bytes y la variante móvil de 432 px pesa 7.990 bytes. El scrub completo pesa 218.262 bytes. En la futura landing deben descargarse el video o el scrub de apertura según el modo elegido.

Se revisaron en navegador local las láminas SVG de [cotas](../../production/noir/review/technical-profile.png), [flujo](../../production/noir/review/aero-flow.png) y [arquitectura](../../production/noir/review/architecture-study.png). El NØ1 de las láminas corresponde a la silueta del perfil maestro. Los diagramas incorporan etiquetas y cotas conceptuales. El montaje, la navegación, la legibilidad tipográfica dentro de la interfaz y los tiempos de red de la landing permanecen NOT_RUN.

## Herramientas y procedencia

| Capacidad | Resultado |
|---|---|
| Imagen | ImageGen integrado. Se guardaron originales PNG y [consignas ejecutadas](../../production/noir/GENERATION_LOG.md). |
| Edición fotográfica | Photoshop 2023 detectado. Optimización y tratamiento local producidos con Pillow 13.0.0, NumPy 2.2.4 y SciPy 1.15.2 sobre Python 3.12.4. |
| Video y secuencias | FFmpeg/FFprobe 9.0.2 y compositor de Python utilizados. No había herramienta de generación de video en el inventario. |
| Texturas y máscaras | PNG de producción, WebP para color y máscaras PNG. Los materiales se crearon localmente. |
| Modelado y 3D web | Blender, bpy y Three.js no detectados. No se importaron modelos de terceros. GLB y optimización de malla quedaron BLOCKED. |
| Diagrama y QA | SVG original local, render estático de láminas en Chrome y hojas de contacto generadas con Pillow. |
| Costos y seguridad | Se usó generación integrada y herramientas locales, sin activar nuevas suscripciones. Fuentes y medios publicables están en raíces distintas. Los SVG son estáticos y se revisó que el paquete público carezca de referencias externas y scripts. |

El gate aplica a medios de campaña. [El contrato de integración](CLAUDE_HANDOFF.md) registra las verificaciones que requieren la web.
