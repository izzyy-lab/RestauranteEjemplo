# Tu Restaurante: sitio del menú

## Abrir

Abre `index.html` con doble clic, o sírvelo con un servidor local:

```
python -m http.server 5510
```

Luego entra a http://localhost:5510.

## Dónde editar

| Qué | Archivo |
|---|---|
| Platos, precios, ingredientes, etiquetas, imágenes y plato inicial de cada categoría | `menu.js`. Para usar una foto, cambia `imagen` y pon `placeholder: false`. La etiqueta "PLACEHOLDER" desaparece sola. |
| Paleta | `styles.css`, bloque `:root` (líneas 4–5) |
| Color de cada categoría | `styles.css`, reglas `#hamburguesas`, `#perros`, `#papas` y `#bebidas` (líneas ~291–294) |
| Textos: inicio, presentación, marquesina, redes y footer (dirección, horario, cuenta de Instagram) | `index.html` |
| Enlace "Pedir ahora", redes sociales y legales (ahora `#`) | `index.html` |
| Animaciones (velocidades, distancias) | `main.js` |

## Assets por sustituir

Formato de todos los assets: WebP con fondo transparente, luz cálida desde arriba a la izquierda y vista 3/4.

| Asset | Estado | Ruta |
|---|---|---|
| Platos: Doble Queso, BBQ Ahumada, Picante, los 4 perros, las 4 papas y las 4 bebidas (15) | Placeholder SVG | `assets/platos/<plato>.webp`, de unos 1600 px y hasta 200 KB, más su miniatura `-thumb.webp` de 240 px |
| Ingredientes: jalapeño, tocineta, cebolla, hoja, papa, limón, hielo | Placeholder SVG | `assets/ing/<ingrediente>.webp`, de unos 600 px y hasta 40 KB |
| 11 stories de redes | Degradados | `assets/redes/01.webp`… (540×960) |
| Logo y mascota | Listos (SVG original) | `assets/marca/` |

Ya son fotos reales: la hamburguesa Clásica y los ingredientes lechuga, carne, queso y tomate.

## Referencia

- `diseno/ESPECIFICACION.md`: medidas sacadas de Figma.
- `diseno/PLAN.md`: plan técnico.
- `diseno/comparacion/`: capturas Figma | sitio, por sección.
