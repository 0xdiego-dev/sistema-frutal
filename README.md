# Sistema Frutal Classic OS Edition - Ensaladas y Vitaminas

Aplicación de demostración para iniciar sesión, elegir cuatro frutas y consultar el total aproximado de calorías y las vitaminas combinadas.

## Instalación y ejecución

Desde esta carpeta, instale las dependencias y ejecute el servidor:

```powershell
python -m pip install -r requerimientos.txt
uvicorn main:app --reload
```

La API estará disponible en `http://127.0.0.1:8000`. Abra `index.html` en el navegador para utilizar la interfaz.
