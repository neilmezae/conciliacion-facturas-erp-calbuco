#!/usr/bin/env python3
"""Genera 02_insertar_documentos.sql con embeddings REALES (simulador del laboratorio o clave propia).

Uso (desde esta carpeta, con el laboratorio levantado):
    python3 generar_inserts.py
Requiere GEMINI_KEY en el entorno. Opcional: GEMINI_BASE=http://localhost:5691/gemini-sim
No se escribe ninguna clave en los archivos generados.
"""
import glob, json, os, sys, urllib.request

BASE = os.environ.get("GEMINI_BASE", "http://localhost:5691/gemini-sim")
KEY = os.environ.get("GEMINI_KEY") or sys.exit("Define GEMINI_KEY en el entorno (la clave no se guarda en el repositorio)")
URL = f"{BASE}/v1beta/models/gemini-embedding-lab:embedContent"
DIM = 3072

def embed(texto):
    req = urllib.request.Request(
        URL, data=json.dumps({"content": {"parts": [{"text": texto}]}}).encode(),
        headers={"x-goog-api-key": KEY, "Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)["embedding"]["values"]

def q(s):
    return "'" + s.replace("'", "''") + "'"

filas = []
for i, ruta in enumerate(sorted(glob.glob("docs/*.md")), start=1):
    lineas = open(ruta, encoding="utf-8").read().strip().split("\n")
    titulo = lineas[0].lstrip("# ").strip()
    texto = " ".join(l.strip() for l in lineas[1:] if l.strip())
    vec = embed(f"{titulo}. {texto}")
    if len(vec) != DIM:
        sys.exit(f"{ruta}: el vector tiene {len(vec)} dimensiones, se esperaban {DIM}")
    print(f"OK {ruta}: {len(vec)} dimensiones")
    filas.append(f"INSERT INTO procedimientos_conciliacion (id, titulo, texto, embedding) VALUES "
                 f"({i}, {q(titulo)}, {q(texto)}, '[{','.join(str(v) for v in vec)}]');")

open("02_insertar_documentos.sql", "w", encoding="utf-8").write("\n".join(filas) + "\n")
print("Listo: 02_insertar_documentos.sql. Ejecutarlo en pgvector y luego 03_verificar_y_consultar.sql")
