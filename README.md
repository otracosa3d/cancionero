# Cancionero

Letra y acordes de guitarra que avanzan solos mientras cantas. Funciona en el celular y, después de abrirlo una vez, también sin internet.

## Publicarlo

En el repositorio: **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**. Queda en `https://otracosa3d.github.io/cancionero/`.

## Agregar canciones

**Agregar canción**, pega la letra con los acordes y guarda. Acepta acordes sobre la letra o entre corchetes (`[Am]`), en `DO RE MI` o `C D E`.

- **Buscar en LaCuerda / Cifra Club** abre la búsqueda en otra pestaña. Copia la canción, vuelve y toca **Pegar canción copiada**.
- **Cargar un PDF** lee un cancionero en PDF y separa sus canciones. Se procesa en tu celular: el archivo no se sube a ninguna parte. No sirve con PDF escaneados. También lee cancioneros con las páginas acostadas y en varias columnas.

## Listas

**+ Nueva lista** arma un repertorio en el orden que elijas. Al final de cada canción aparece un botón para pasar a la siguiente.

## Tocar

- **Empezar** hace avanzar la letra. Toca cualquier línea para saltar a ella.
- Las palabras se van poniendo en **negrita** a medida que avanzan, y la que toca cantar queda en color. El tiempo de cada línea se reparte según las sílabas, así que es aproximado; mejora si marcas el ritmo cantando.
- **Ajustes → Seguir mi voz** hace que la letra avance con lo que cantas. Necesita micrófono, internet y Chrome o Safari. El navegador puede enviar el audio a Google o Apple para reconocerlo; la página no lo guarda. Las líneas sin letra pasan por tiempo.
- **Ajustes** cambia tono, capo, tamaño de letra, tipo de acordes y velocidad.
- **Marcar el ritmo cantando** guarda cuánto dura cada línea, para que avance como tú la cantas.
- Toca un acorde para escucharlo.
- Con teclado o pedal Bluetooth: espacio para empezar o pausar, flechas o Re Pág/Av Pág para cambiar de línea.

## Cantar con otros

**Cantar con otros** abre una sala y te da un link y un código QR. Quien entre ve la canción que tienes abierta, y la letra avanza junto contigo, por tiempo o siguiendo tu voz. No necesita cuenta ni tener la canción.

- Cada persona ajusta en su celular el tamaño de letra y si quiere ver los acordes.
- Si cambias de canción o de tono, a los demás también les cambia.
- La sala sigue abierta aunque recargues la página, hasta que la cierres o pasen 12 horas.

Usa Supabase Realtime (proyecto `cancionero`), que solo pasa los mensajes entre los celulares. En el plan gratis, Supabase puede pausar el proyecto si no se usa por cerca de una semana; se reactiva desde su panel.

## Dónde quedan las canciones

Solo en el navegador de cada persona. Con una sala abierta, la canción que cantas se envía a quienes entraron, pero no se guarda en internet. No se suben a este repositorio, que es público: las letras suelen tener derechos de autor. **Guardar respaldo** descarga un archivo para pasarlas a otro celular.
