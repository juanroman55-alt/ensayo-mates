# Ensayo

Juegos para practicar matemáticas y lengua en casa. App web (PWA) sin cuentas, sin analítica y sin servicios externos: todo se guarda en el dispositivo.

- `app/`: la aplicación (HTML, CSS y JavaScript sin dependencias).
- `tests/`: pruebas de la lógica (`npm test`, requiere Node 20 o superior).

Para probarla en local, sirve la carpeta `app/` con cualquier servidor estático.
Si cambias un archivo de `app/`, sube `VERSION` en `app/sw.js` para que los dispositivos actualicen la copia sin conexión.
