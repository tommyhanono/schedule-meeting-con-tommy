# Agenda con Tommy

Web app para agendar reuniones directamente en el calendario de Tommy, con confirmación automática por email.

**Stack:** HTML + CSS + JS estático (GitHub Pages) + Google Apps Script (backend sin API keys)

---

## 🚀 Setup en 6 pasos

### Paso 1 — Crear el proyecto en Google Apps Script

1. Ve a [script.google.com](https://script.google.com) (inicia sesión con la cuenta de Google donde está tu calendario).
2. Haz clic en **"Nuevo proyecto"**.
3. Renombra el proyecto a `Agenda con Tommy` (opcional, solo para organizarte).

---

### Paso 2 — Pegar el código del backend

1. Borra el contenido que aparece por defecto en el editor (`function myFunction() {}`).
2. Copia todo el contenido del archivo `Code.gs` de este repositorio.
3. Pégalo en el editor de Apps Script.
4. Guarda con **Ctrl+S** (o Cmd+S en Mac).

---

### Paso 3 — Desplegar como Web App

1. Haz clic en el botón azul **"Implementar"** → **"Nueva implementación"**.
2. Haz clic en el ícono de engranaje ⚙ junto a "Tipo" y selecciona **"Aplicación web"**.
3. Configura así:
   - **Descripción:** `v1` (o lo que quieras)
   - **Ejecutar como:** `Yo (tu email)`
   - **Quién tiene acceso:** `Cualquier persona` (incluso anónimos)
4. Haz clic en **"Implementar"**.
5. Aparecerá un cuadro con la **URL de la aplicación web** — cópiala, la necesitas en el siguiente paso.

> ⚠️ Si Google te pide permisos de acceso a Calendar y Gmail, acepta todos. Son necesarios para crear eventos y enviar el email de confirmación.

---

### Paso 4 — Conectar el frontend con el backend

1. Abre el archivo `index.html` con cualquier editor de texto.
2. Busca esta línea cerca del inicio del script (aprox. línea 280):
   ```js
   const APPS_SCRIPT_URL = "PASTE_YOUR_APPS_SCRIPT_URL_HERE";
   ```
3. Reemplaza `PASTE_YOUR_APPS_SCRIPT_URL_HERE` con la URL que copiaste en el paso anterior. Ejemplo:
   ```js
   const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycb.../exec";
   ```
4. Guarda el archivo.

---

### Paso 5 — Publicar en GitHub Pages

1. Crea un repositorio nuevo en [github.com](https://github.com) (puede ser público o privado con Pages habilitado).
2. Sube el archivo `index.html` al repositorio (arrastra y suelta en la interfaz web, o usa `git push`).
3. Ve a **Settings → Pages** en tu repositorio.
4. En **"Source"**, selecciona la rama `main` (o `master`) y carpeta `/ (root)`.
5. Guarda. GitHub te dará una URL tipo `https://tu-usuario.github.io/tu-repo/`.

> El sitio puede tardar 1-2 minutos en aparecer la primera vez.

---

### Paso 6 — Probar el flujo completo

1. Abre la URL de GitHub Pages en tu navegador.
2. Llena el formulario con tus datos reales (usa tu propio email para recibir la confirmación).
3. Selecciona una fecha y hora que esté libre en el calendario de Tommy.
4. Haz clic en **"Solicitar Reunión"**.
5. Verifica que:
   - Aparece el estado de éxito en la pantalla.
   - Llegó un email de confirmación a la dirección que ingresaste.
   - El evento apareció en el Google Calendar de Tommy.
6. Prueba también seleccionar un horario que ya esté ocupado — debería aparecer el mensaje de error sin borrar el formulario.

---

## 🛠 Re-despliegues futuros

Si modificas el `Code.gs`, debes crear una **nueva implementación** para que los cambios surtan efecto:

1. **"Implementar"** → **"Administrar implementaciones"**.
2. Haz clic en el ícono de editar (lápiz) de la implementación activa.
3. Cambia la versión a **"Nueva versión"**.
4. Haz clic en **"Implementar"**.

La URL del Web App **no cambia** entre versiones, así que no necesitas actualizar el `index.html`.

---

## 📁 Archivos del proyecto

| Archivo    | Descripción |
|------------|-------------|
| `index.html` | Frontend completo (HTML + CSS + JS). Se despliega en GitHub Pages. |
| `Code.gs`    | Backend en Google Apps Script. Verifica conflictos, crea el evento en Calendar y envía el email de confirmación. |
| `README.md`  | Este archivo de instrucciones. |

---

## 🔗 Links

- **Demo:** `https://TU-USUARIO.github.io/TU-REPO/` ← actualiza esto
- **Apps Script:** [script.google.com](https://script.google.com)
- **GitHub Pages docs:** [pages.github.com](https://pages.github.com)
