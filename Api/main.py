from contextlib import asynccontextmanager
from io import BytesIO
import os
from pathlib import Path
import json
import re

import keras
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image


BASE_DIR = Path(__file__).resolve().parent
LABELS: list[str] = []
MODEL = None
CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,capacitor://localhost,https://localhost",
    ).split(",")
    if origin.strip()
]


def nombre_legible(etiqueta: str) -> str:
    """Convierte la etiqueta técnica del modelo en un nombre presentable."""
    texto = re.sub(r"\s+", " ", etiqueta.replace("_", " ")).strip()
    return texto[:1].upper() + texto[1:]


def cargar_modelo() -> None:
    global LABELS, MODEL
    with (BASE_DIR / "labels.json").open(encoding="utf-8") as archivo:
        LABELS = json.load(archivo)
    with (BASE_DIR / "config.json").open(encoding="utf-8") as archivo:
        configuracion = json.load(archivo)
    MODEL = keras.Model.from_config(configuracion["config"])
    MODEL.load_weights(BASE_DIR / "model.weights.h5")


@asynccontextmanager
async def lifespan(_: FastAPI):
    cargar_modelo()
    yield


app = FastAPI(title="Mi Jardín · Inferencia de plantas", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/")
async def inicio():
    return {
        "servicio": "Mi Jardín · Inferencia de plantas",
        "salud": "/health",
        "documentacion": "/docs",
        "identificar": "POST /identificar",
        "correcciones": "POST /correcciones",
    }


@app.get("/salud")
@app.get("/health", include_in_schema=False)
async def salud():
    return {"ok": True, "clases": len(LABELS)}


async def leer_imagen(archivo: UploadFile) -> Image.Image:
    try:
        contenido = await archivo.read()
        return Image.open(BytesIO(contenido)).convert("RGB")
    except Exception as error:
        raise HTTPException(status_code=400, detail="El archivo no es una imagen válida.") from error


@app.post("/identificar")
async def identificar(archivo: UploadFile = File(...)):
    imagen = await leer_imagen(archivo)
    imagen = imagen.resize((224, 224), Image.Resampling.BILINEAR)
    entrada = np.asarray(imagen, dtype=np.float32)[None, ...]
    predicciones = np.asarray(MODEL.predict(entrada, verbose=0)[0], dtype=np.float32)
    indices = np.argsort(predicciones)[::-1][:3]
    alternativas = [
        {
            "etiqueta": LABELS[int(indice)],
            "nombre": nombre_legible(LABELS[int(indice)]),
            "confianza": round(float(predicciones[indice]) * 100, 1),
        }
        for indice in indices
    ]
    return {"mejor_coincidencia": alternativas[0], "alternativas": alternativas}


@app.post("/correcciones")
async def correcciones(
    archivo: UploadFile = File(...),
    etiqueta_real: str = Form(...),
):
    etiqueta_segura = re.sub(r"[^a-zA-Z0-9._-]+", "_", etiqueta_real).strip("._")
    if not etiqueta_segura:
        raise HTTPException(status_code=400, detail="La etiqueta real no es válida.")
    destino = BASE_DIR / "dataset_correcciones" / etiqueta_segura
    destino.mkdir(parents=True, exist_ok=True)
    extension = Path(archivo.filename or "foto.jpg").suffix.lower()
    if extension not in {".jpg", ".jpeg", ".png", ".webp"}:
        extension = ".jpg"
    nombre = f"{__import__('secrets').token_hex(12)}{extension}"
    (destino / nombre).write_bytes(await archivo.read())
    return {"ok": True, "etiqueta_real": etiqueta_real}
