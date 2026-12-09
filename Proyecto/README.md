**Alumno:** Gael Onofre García | **No. Control:** 23100190  
**Materia:** Desarrollo de API REST

Proyecto final de una API REST para consultar y administrar un catálogo de monstruos de *Monster Hunter*, desarrollada con **Node.js**, **Express** y conectada a una base de datos en línea en **Supabase (PostgreSQL)**. Cuenta con protección por **API Key**, validaciones con **Zod** y enlaces **HATEOAS** con `halson`.

## Rutas disponibles

| Método | Ruta | Acceso | Función |
| :--- | :--- | :--- | :--- |
| `GET` | `/monstruos` | Público | Devuelve todos los monstruos o filtra usando parámetros query (`nombre`, `especie`, `elemento`, `debilidad`, `peligro`). |
| `GET` | `/monstruos/{id}` | Público | Consulta un monstruo por su `id` e incluye enlaces HATEOAS. |
| `POST` | `/monstruos` | `x-api-key` | Da de alta un nuevo monstruo en la base de datos. |
| `PUT` | `/monstruos/{id}` | `x-api-key` | Actualiza los datos de un monstruo existente por su `id`. |
| `DELETE` | `/monstruos/{id}` | `x-api-key` | Elimina un monstruo de la base de datos por su `id`. |
| `GET` | `/api-docs` | Público | Documentación interactiva de la API con RapiDoc. |
| `GET` | `/api-spec` | Público | Especificación OpenAPI 3.0 en formato JSON. |

## Autenticación (API Key)

Las rutas de consulta (`GET`) son libres, mientras que las operaciones que modifican la base de datos (`POST`, `PUT` y `DELETE`) requieren enviar la llave de acceso en el encabezado HTTP `x-api-key` (o desde la pestaña **Authentication** de esta documentación):

```http
x-api-key: mh-gremio-2026
```

## Objetos que recibe y responde

*(Los esquemas detallados también se pueden consultar abajo en la sección **Schemas**).*

### Objeto que recibe (`POST` y `PUT`)
Para registrar un monstruo nuevo en `POST /monstruos` se envía un JSON en el body con estos datos (en `PUT /monstruos/{id}` solo es necesario enviar los campos que se quieran modificar):

```json
{
  "nombre": "Rathalos Prueba",
  "especie": "Wyvern Volador",
  "peligro": 8,
  "elementos": ["Fuego"],
  "debilidades": ["Dragón", "Rayo"],
  "habitats": ["Bosque Primigenio"],
  "descripcion": "Wyvern volador territorial que ataca con fuego."
}
```

### Objetos que responde
- **Consulta general (`GET /monstruos`):** Regresa un arreglo JSON con los objetos `Monstruo` encontrados.
- **Consulta por ID (`GET /monstruos/{id}`):** Regresa el objeto del monstruo junto con la propiedad `_links` de HATEOAS (`self`, `actualizar`, `eliminar`, `coleccion`).
- **Alta y actualización (`POST` y `PUT`):** Regresa `{ "mensaje": "...", "datos": { ... } }` con el registro guardado.
- **Baja (`DELETE /monstruos/{id}`):** Regresa `{ "mensaje": "...", "eliminado": { ... } }` con los datos del monstruo borrado.

## Manejo de errores comunes

La API devuelve respuestas JSON uniformes con `status`, `code` y `error` sin exponer rutas internas ni trazas del servidor:

| Código HTTP | Código API | Descripción | Solución recomendada |
| :--- | :--- | :--- | :--- |
| `400` | `INVALID_JSON` | El body enviado tiene un JSON con errores de sintaxis. | Revisar comillas, comas y llaves del cuerpo JSON. |
| `400` | `INVALID_ID` | El parámetro `id` de la ruta no es un número entero. | Enviar un identificador numérico válido en la URL (ej. `/monstruos/102`). |
| `400` | `VALIDATION_ERROR` | Los campos del body no cumplen las reglas de validación de Zod. | Revisar el arreglo `errores` devuelto para corregir los campos indicados. |
| `401` | `UNAUTHORIZED_API_KEY` | No se envió `x-api-key` o la llave proporcionada es incorrecta. | Incluir el header `x-api-key` válido antes de ejecutar `POST`, `PUT` o `DELETE`. |
| `404` | `RESOURCE_NOT_FOUND` | El ID del monstruo buscado no existe en la base de datos. | Verificar que el `id` exista consultando `GET /monstruos`. |
| `500` | `INTERNAL_SERVER_ERROR` | Error inesperado al procesar la solicitud en el servidor. | Intentar de nuevo más tarde y revisar los logs del servidor. |
