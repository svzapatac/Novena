# Conectar la Novena a Google Sheets (una sola vez)

1. Entre a https://sheets.new con la cuenta de Google de la novena. Póngale de nombre "Novena asistencia".
2. Menú **Extensiones > Apps Script**.
3. Borre lo que aparezca y pegue todo el contenido de `Codigo.gs`.
4. Arriba cambie `CAMBIE-ESTE-PIN` por un PIN que elijan (por ejemplo 4 o 5 números). Guarde con el ícono del disquete.
5. Botón azul **Implementar > Nueva implementación**. En el engranaje elija **Aplicación web**.
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
6. **Implementar**, acepte los permisos (Avanzado > Ir a proyecto) y copie la **URL de la aplicación web** (termina en `/exec`).
7. En la página de Resultados abra "Compartir entre todos los celulares", pegue la URL y el PIN y toque Conectar.
8. Ahí mismo toque "Copiar enlace para otros celulares" y envíelo por WhatsApp. Cada celular lo abre una sola vez.

Si cambian el código del script, hay que volver a Implementar > Administrar implementaciones > editar > Nueva versión.
