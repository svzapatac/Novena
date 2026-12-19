# Asistencia de la Novena

Páginas web sin base de datos, solo para niños:

- `index.html`: registro de asistencia.
- `resultados.html`: resultados por noche y por niño, y la conexión para compartir entre celulares.
- `estilo.css` y `comun.js`: diseño y código compartido.
- `google-sheets/`: script de Google (Apps Script) y guía para que todos los celulares compartan los mismos datos, guardados en una hoja de cálculo de Google de la propia novena.

Sin conectar, los datos quedan solo en el navegador del celular (localStorage).
Conectado a Google Sheets, todos los celulares ven los mismos datos y funciona aunque se vaya el internet un rato (los cambios se envían al volver).

Publicada con GitHub Pages: Settings > Pages > Deploy from a branch > `main` / root.
No se suben nombres de niños a este repositorio, que es público.
