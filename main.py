from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import os

app = FastAPI(title="Sistema Frutal Classic OS Edition - Ensaladas y Vitaminas")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if os.path.exists("frontend"):
    app.mount("/static", StaticFiles(directory="frontend"), name="static")
    app.mount("/frontend", StaticFiles(directory="frontend"), name="frontend")


@app.get("/", include_in_schema=False)
def inicio():
    return FileResponse("index.html")


class LoginRequest(BaseModel):
    username: str
    password: str


class SeleccionRequest(BaseModel):
    fruta_id: int


CATALOGO_FRUTAS = [
    {"id": 1, "nombre": "Manzana", "vitamina": "Vitamina C", "calorias": 52},
    {"id": 2, "nombre": "Banano", "vitamina": "Potasio", "calorias": 89},
    {"id": 3, "nombre": "Fresa", "vitamina": "Vitamina C", "calorias": 32},
    {"id": 4, "nombre": "Mango", "vitamina": "Vitamina A", "calorias": 60},
    {"id": 5, "nombre": "Piña", "vitamina": "Vitamina C", "calorias": 50},
    {"id": 6, "nombre": "Naranja", "vitamina": "Vitamina C", "calorias": 47},
    {"id": 7, "nombre": "Papaya", "vitamina": "Vitamina A", "calorias": 43},
    {"id": 8, "nombre": "Kiwi", "vitamina": "Vitamina C", "calorias": 61},
    {"id": 9, "nombre": "Arándano", "vitamina": "Vitamina K", "calorias": 57},
]

frutas_seleccionadas = []


@app.post("/login")
def login(req: LoginRequest):
    if not req.username.strip() or not req.password.strip():
        raise HTTPException(status_code=400, detail="Escriba usuario y contraseña.")
    return {
        "mensaje": "Bienvenido al Sistema Frutal Classic OS",
        "access_token": "token_classic_demo",
        "usuario": req.username,
    }


@app.get("/catalogo")
def obtener_catalogo():
    return CATALOGO_FRUTAS


@app.get("/seleccion")
def obtener_seleccion():
    return frutas_seleccionadas


@app.post("/seleccion")
def agregar_fruta(req: SeleccionRequest):
    try:
        if len(frutas_seleccionadas) >= 4:
            raise HTTPException(status_code=400, detail="La ensalada admite un máximo de 4 frutas.")

        fruta = next((f for f in CATALOGO_FRUTAS if f["id"] == req.fruta_id), None)
        if not fruta:
            raise HTTPException(status_code=404, detail="Fruta no encontrada.")

        if any(f["id"] == req.fruta_id for f in frutas_seleccionadas):
            raise HTTPException(status_code=400, detail="La fruta ya está agregada.")

        frutas_seleccionadas.append(fruta)
        match len(frutas_seleccionadas):
            case 1:
                mensaje = "¡Buen comienzo! Añade 3 frutas más."
            case 2:
                mensaje = "¡Va tomando forma! Añade 2 frutas más."
            case 3:
                mensaje = "¡Casi lista! Añade 1 fruta más."
            case 4:
                mensaje = "¡Ensalada completa! Tu resumen nutricional está listo."
            case _:
                mensaje = "Fruta añadida a la ensalada."

        completado = True if len(frutas_seleccionadas) == 4 else False
        return {
            "mensaje": mensaje,
            "seleccion": frutas_seleccionadas,
            "completado": completado,
        }
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="No se pudo agregar la fruta.") from exc


@app.put("/seleccion/{posicion}")
def cambiar_fruta(posicion: int, req: SeleccionRequest):
    if posicion < 0 or posicion >= len(frutas_seleccionadas):
        raise HTTPException(status_code=404, detail="Posición no válida.")

    fruta_nueva = next((f for f in CATALOGO_FRUTAS if f["id"] == req.fruta_id), None)
    if not fruta_nueva:
        raise HTTPException(status_code=404, detail="Fruta no encontrada.")

    if any(f["id"] == req.fruta_id and i != posicion for i, f in enumerate(frutas_seleccionadas)):
        raise HTTPException(status_code=400, detail="La fruta ya está seleccionada en otra posición.")

    frutas_seleccionadas[posicion] = fruta_nueva
    return {
        "mensaje": "Fruta reemplazada.",
        "seleccion": frutas_seleccionadas,
    }


@app.delete("/seleccion/{posicion}")
def eliminar_fruta(posicion: int):
    if posicion < 0 or posicion >= len(frutas_seleccionadas):
        raise HTTPException(status_code=404, detail="Posición no válida.")

    fruta_eliminada = frutas_seleccionadas.pop(posicion)
    return {
        "mensaje": f"Se quitó {fruta_eliminada['nombre']} de la ensalada.",
        "seleccion": frutas_seleccionadas,
    }
