# Asistencia de la Novena

Dos páginas web sin servidor ni base de datos:

- `index.html`: registro de asistencia (para quien recibe a la gente).
- `resultados.html`: resultados por noche y por persona (para ver el recuento).
- `estilo.css` y `comun.js`: diseño y código compartido.

Los datos se guardan en el navegador del celular donde se registra (localStorage).
La página de resultados lee los mismos datos, así que se ven en el mismo celular y navegador.

Para pasar los datos a otro aparato: Resultados > Descargar y copias de seguridad > Copia de seguridad,
y en el otro aparato Restaurar copia.

Publicada con GitHub Pages: Settings > Pages > Deploy from a branch > `main` / root.
