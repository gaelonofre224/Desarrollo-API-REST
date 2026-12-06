# Monster Hunter Guild API - Monstruopedia

API RESTful desarrollada con **Node.js**, **Express** y **Supabase (PostgreSQL)** para gestionar la enciclopedia oficial de monstruos del universo de *Monster Hunter*. Permite realizar operaciones **CRUD completas** (consultar, filtrar, registrar, actualizar y eliminar monstruos), validación de esquemas con **Zod** y navegación hipermedia **HATEOAS**.

---

## Características Principales

- **Operaciones CRUD completas:** Endpoints `GET`, `POST`, `PUT` y `DELETE` sobre el recurso `/monstruos`.
- **Base de datos en la nube (PaaS):** Persistencia en **Supabase (PostgreSQL)**.
- **Filtros por Query String:** Búsqueda combinable por `nombre`, `especie`, `elemento`, `debilidad` y nivel de `peligro`.
- **Validación de Payloads:** Validación estricta de tipos y rangos mediante **Zod**.
- **HATEOAS (Nivel 3 REST):** Inclusión de enlaces hipermedia (`_links`) en recursos individuales con **Halson**.
- **Especificación OpenAPI 3.0:** Documentación interactiva en `/api-docs` y especificación JSON cruda en `/api-spec`.

---

## Resumen de Endpoints

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/monstruos` | Obtiene la lista de monstruos (acepta filtros opcionales por *query string*). |
| `GET` | `/monstruos/{id}` | Obtiene el detalle de un monstruo específico por su `id` con enlaces HATEOAS. |
| `POST` | `/monstruos` | Registra un nuevo monstruo validando el *payload* JSON recibido. |
| `PUT` | `/monstruos/{id}` | Actualiza total o parcialmente los atributos de un monstruo existente. |
| `DELETE` | `/monstruos/{id}` | Elimina un monstruo del catálogo por su `id`. |
| `GET` | `/api-docs` | Interfaz visual interactiva de la documentación OpenAPI (Swagger UI). |
| `GET` | `/api-spec` | Devuelve la estructura completa de la especificación OpenAPI en formato JSON. |

---

## Objetos que Recibe y Responde la API

*(El detalle técnico interactivo también se encuentra al final de esta página en la sección **Schemas**).*

### 1. Objeto que recibe (`POST /monstruos` y `PUT /monstruos/{id}`)
En las peticiones de creación (`POST`) se envía un objeto JSON en el cuerpo (*body*) con la siguiente estructura (en `PUT` todos los campos son opcionales):

```json
{
  "nombre": "Lagiacrus",
  "especie": "Leviatán",
  "peligro": 8,
  "elementos": ["Rayo", "Agua"],
  "debilidades": ["Fuego", "Dragón"],
  "habitats": ["Isla Desierta", "Bosque Inundado"],
  "descripcion": "El Señor de los Mares. Genera descargas eléctricas con los órganos dorsales de su espalda."
}
```

### 2. Objetos que responde

- **Lista de monstruos (`GET /monstruos` - `200 OK`):** Devuelve un arreglo JSON de objetos `Monstruo` (`id`, `nombre`, `especie`, `peligro`, `elementos`, `debilidades`, `habitats`, `descripcion`).
- **Detalle de monstruo (`GET /monstruos/{id}` - `200 OK`):** Devuelve el objeto `MonstruoDetalle`, que incluye todas las propiedades del monstruo más la propiedad `_links` con enlaces HATEOAS (`self`, `actualizar`, `eliminar`, `coleccion`).
- **Creación / Actualización (`POST` `201 Created` / `PUT` `200 OK`):** Devuelve `{ "mensaje": "...", "datos": { ...MonstruoDetalle } }`.
- **Eliminación (`DELETE /monstruos/{id}` - `200 OK`):** Devuelve `{ "mensaje": "...", "eliminado": { ...Monstruo } }`.
- **Errores (`400 Bad Request` / `404 Not Found`):** Devuelve un objeto JSON indicando la causa del error y, en caso de fallar la validación de Zod, el listado detallado de campos inválidos (`{ "error": "Validación fallida con Zod", "errores": [...] }`).
