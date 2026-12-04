# Tu Restaurante: sitio del menú

## Abrir

Abre `index.html` con doble clic, o sírvelo con un servidor local:

```
python -m http.server 5510
```

Luego entra a http://localhost:5510.

## Estructura

```
sitio-menu-restaurante/
├── index.html                  Página (se queda en la raíz para abrirla con doble clic)
├── css/styles.css              Estilos, paleta y posiciones
├── js/
│   ├── menu.js                 Datos del menú: platos, precios, imágenes
│   └── main.js                 Interacción y animaciones (GSAP)
├── assets/                     Todo lo que carga la web
│   ├── platos/                 Fotos de platos (.webp) y miniaturas (-thumb.webp)
│   ├── ingredientes/           Fotos de ingredientes (.webp)
│   ├── placeholders/           Dibujos temporales (.svg) hasta tener fotos
│   └── marca/                  Mascota, sello, borde rasgado (.svg)
├── originales/                 Material fuente: la web NO lo carga (solo local, no se sube)
│   ├── fotos/                  Fotos tal como llegaron
│   └── recortes/               Recortes con fondo transparente (.png), antes de pasar a WebP
├── docs/                       Documentación de trabajo (solo local, no se sube)
│   ├── marca.md                Identidad: paleta, tipografías, tono, mascota
│   ├── especificacion.md       Medidas sacadas de Figma
│   ├── plan-tecnico.md         Plan técnico con el que se programó
│   ├── figma/                  Capturas de Figma por sección
│   └── comparacion/            Figma | sitio, lado a lado
├── herramientas/               Scripts de Python para preparar imágenes y capturas
└── .claude/agents/             Agentes planificador (Opus) y programador (Haiku) (solo local)
```

## Dónde editar

| Qué | Archivo |
|---|---|
| Platos, precios, ingredientes, etiquetas, imágenes y plato inicial | `js/menu.js`. Para usar una foto, cambia `imagen` y pon `placeholder: false`; la etiqueta "PLACEHOLDER" desaparece sola. |
| Paleta | `css/styles.css`, bloque `:root` (líneas 4–5) |
| Color de cada categoría | `css/styles.css`, reglas `#hamburguesas`, `#perros`, `#papas` y `#bebidas` (líneas ~291–294) |
| Textos: inicio, presentación, marquesina, redes y footer (dirección, horario, Instagram) | `index.html` |
| Enlaces "Pedir ahora", redes y legales (ahora `#`) | `index.html` |
| Animaciones (velocidades, distancias) | `js/main.js` |

## Assets por sustituir

Todos los assets nuevos van en WebP con fondo transparente, luz cálida desde arriba a la izquierda y vista 3/4.

| Asset | Estado | Ruta |
|---|---|---|
| Platos: Doble Queso, BBQ Ahumada, Picante, 4 perros, 4 papas y 4 bebidas (15) | Placeholder SVG | `assets/platos/<plato>.webp`, de unos 1600 px y hasta 200 KB, más su miniatura `-thumb.webp` de 240 px |
| Ingredientes: jalapeño, tocineta, cebolla, hoja, papa, limón, hielo | Placeholder SVG | `assets/ingredientes/<ingrediente>.webp`, de unos 600 px y hasta 40 KB |
| 11 stories de redes | Degradados | `assets/redes/01.webp`… (540×960) |
| Logo y mascota | Listos (SVG original) | `assets/marca/` |

Ya son fotos reales: la hamburguesa Clásica y la lechuga, la carne, el queso y el tomate.

## Herramientas

Necesitan Python con:

```
pip install rembg pillow
```

- **Recortar el fondo de una foto nueva:**

  ```
  python herramientas/recortar_fondo.py originales/fotos/<foto>.png assets/platos/<plato>.webp
  ```

  Si la salida termina en `.webp`, se guarda directamente en WebP. Para conservar el recorte en PNG, guárdalo en `originales/recortes/`.

- **Regenerar las comparaciones con Figma**, con el servidor local encendido:

  ```
  python herramientas/comparar_con_figma.py http://localhost:5510/ . 1440 375
  ```
