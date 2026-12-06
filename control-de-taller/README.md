# Control de Taller (PWA)

App de gestión de taller mecánico que se instala como aplicación y funciona sin internet.
Clientes, vehículos con fotos, órdenes de trabajo, cotizaciones, cobros, inventario, compras,
reportes y usuarios (administrador y mecánico).

## Qué contiene

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Toda la aplicación en un solo archivo |
| `manifest.webmanifest` | Nombre, colores e iconos para instalarla |
| `sw.js` | Service worker: guarda la app en el dispositivo para abrirla sin internet |
| `pwa.js` | Botón y aviso de instalación, aviso de actualización, indicador de conexión |
| `icons/` | Iconos (normal, adaptable de Android, iOS y favicon) |
| `screenshots/` | Capturas que Chrome muestra en su ventana de instalación |
| `_headers` | Reglas de caché para Netlify y Cloudflare Pages |

## Importante: hay que publicarla con HTTPS

Los navegadores solo instalan una PWA y activan el modo sin internet cuando se abre desde una
dirección **https://** (o desde `localhost` para pruebas). Si abres `index.html` con doble clic
(`file://`) la app funciona, pero **no** se puede instalar.

Opciones gratuitas para publicarla (sirven la carpeta tal cual, sin compilar nada):

- **Netlify:** entra a app.netlify.com/drop y arrastra esta carpeta.
- **Cloudflare Pages:** crea un proyecto con "Direct Upload" y sube la carpeta.
- **GitHub Pages:** sube la carpeta a un repositorio y activa Pages en Settings.
- **Tu propio servidor:** copia la carpeta a cualquier hosting con HTTPS.

Para probar en tu computadora: abre una terminal dentro de esta carpeta y ejecuta
`python3 -m http.server 8080`; luego entra a http://localhost:8080.

## Cómo instalarla

- **Android (Chrome):** abre la dirección, acepta el aviso "Instalar Control de Taller" o usa el menú ⋮ → *Instalar app*.
- **Computadora (Chrome o Edge):** botón *Instalar app* del encabezado, o el icono de instalar en la barra de direcciones.
- **iPhone o iPad (Safari):** botón Compartir → *Agregar a pantalla de inicio*.

## Datos y respaldos

Los datos se guardan **en el navegador de cada dispositivo** y no se comparten entre equipos.
Cada dirección web guarda sus propios datos: si cambias de dominio, empiezas en blanco.
Usa *Ajustes → Copiar respaldo* con frecuencia, sobre todo si agregas muchas fotos.
Al instalarla, la app pide al navegador que no borre sus datos por falta de espacio.

## Publicar una actualización

1. Reemplaza los archivos en tu hosting.
2. Si editaste `index.html`, `pwa.js` o los iconos a mano, cambia el número de `VERSION` al inicio de `sw.js`
   (por ejemplo de `1.0-abc` a `1.1`). Sin ese cambio los dispositivos seguirán usando la copia anterior.
3. Quien tenga la app abierta verá el aviso **"Hay una versión nueva"** y podrá actualizar cuando termine
   lo que está capturando. Sus datos no se tocan.

## Limitaciones

- El acceso por PIN separa lo que ve cada rol en pantalla; no sustituye a un servidor con seguridad real.
- La "nota de venta" es un documento interno, no una factura fiscal (CFDI).
- Sin servidor, no hay sincronización entre dispositivos.
