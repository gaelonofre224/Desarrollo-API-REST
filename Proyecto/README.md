**Alumno:** Gael Onofre García | **No. Control:** 23100190  
**Materia:** Desarrollo de API REST

Proyecto final de una API REST para consultar y administrar un catálogo de monstruos de *Monster Hunter*, desarrollada con **Node.js**, **Express** y conectada a una base de datos en línea en **Supabase (PostgreSQL)**. Cuenta con validaciones usando **Zod** y enlaces **HATEOAS** con `halson`.

## Rutas disponibles

| Método | Ruta | Función |
| :--- | :--- | :--- |
| `GET` | `/monstruos` | Devuelve todos los monstruos o filtra usando parámetros query (`nombre`, `especie`, `elemento`, `debilidad`, `peligro`). |
| `GET` | `/monstruos/{id}` | Consulta un monstruo por su `id` e incluye enlaces HATEOAS. |
| `POST` | `/monstruos` | Da de alta un nuevo monstruo en la base de datos. |
| `PUT` | `/monstruos/{id}` | Actualiza los datos de un monstruo existente por su `id`. |
| `DELETE` | `/monstruos/{id}` | Elimina un monstruo de la base de datos por su `id`. |
| `GET` | `/api-docs` | Documentación interactiva de la API con RapiDoc. |
| `GET` | `/api-spec` | Especificación OpenAPI 3.0 en formato JSON. |

## Objetos que recibe y responde

*(Los esquemas detallados también se pueden consultar abajo en la sección **Schemas**).*

### Objeto que recibe (`POST` y `PUT`)
Para registrar un monstruo nuevo en `POST /monstruos` se envía un JSON en el body con estos datos (en `PUT /monstruos/{id}` solo es necesario enviar los campos que se quieran modificar):

```json
{
  "nombre": "Lagiacrus",
  "especie": "Leviatán",
  "peligro": 8,
  "elementos": ["Rayo", "Agua"],
  "debilidades": ["Fuego", "Dragón"],
  "habitats": ["Isla Desierta", "Bosque Inundado"],
  "descripcion": "Genera descargas eléctricas con los órganos dorsales de su espalda."
}
```

### Objetos que responde
- **Consulta general (`GET /monstruos`):** Regresa un arreglo JSON con los objetos `Monstruo` encontrados.
- **Consulta por ID (`GET /monstruos/{id}`):** Regresa el objeto del monstruo junto con la propiedad `_links` de HATEOAS (`self`, `actualizar`, `eliminar`, `coleccion`).
- **Alta y actualización (`POST` y `PUT`):** Regresa un objeto con `{ "mensaje": "...", "datos": { ... } }` incluyendo el registro guardado.
- **Baja (`DELETE /monstruos/{id}`):** Regresa `{ "mensaje": "...", "eliminado": { ... } }` con los datos del monstruo borrado.
- **Errores (`400` y `404`):** Regresa un objeto JSON con la propiedad `error` (y el arreglo `errores` cuando falla la validación de Zod).
