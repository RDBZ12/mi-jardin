# Modelo local de identificación

Coloca aquí los archivos del modelo exportado para que la identificación pueda funcionar sin internet:

- TensorFlow.js: `model.json` y todos sus archivos de pesos `.bin`.
- ONNX Runtime Web: `model.onnx`.

`labels.json` mantiene la relación entre cada índice de salida y una especie del catálogo local. El modelo es opcional: si faltan los pesos, la aplicación devuelve `sin_modelo` y conserva el buscador manual.
