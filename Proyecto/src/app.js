const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const swaggerUI = require('swagger-ui-express');
const swaggerJsDoc = require('swagger-jsdoc');
const rutasMonstruos = require('./routes/Router');

const PORT = process.env.PORT || 8082;
const BASEURL = process.env.PUBLIC_URL
  ? process.env.PUBLIC_URL
  : process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : process.env.RENDER_EXTERNAL_URL
      ? process.env.RENDER_EXTERNAL_URL
      : `http://localhost:${PORT}`;

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

const readmePath = path.join(__dirname, '..', 'README.md');
const readmeFile = fs.existsSync(readmePath)
  ? fs.readFileSync(readmePath, { encoding: 'utf8', flag: 'r' })
  : 'Biblioteca REST API del Gremio de Cazadores para gestionar monstruos de Monster Hunter.';

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Monster Hunter Guild API - Monstruopedia',
      version: '1.0.0',
      description: readmeFile,
      contact: {
        name: 'Proyecto Final - Desarrollo de API REST'
      },
      license: {
        name: 'ISC',
        url: 'https://opensource.org/licenses/ISC'
      }
    },
    servers: [
      {
        url: BASEURL,
        description: process.env.RAILWAY_PUBLIC_DOMAIN || process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL
          ? 'Servidor publicado en plataforma PaaS'
          : 'Servidor de desarrollo local'
      }
    ],
    tags: [
      {
        name: 'Monstruos',
        description: 'Operaciones CRUD sobre la biblioteca de monstruos de Monster Hunter'
      }
    ],
    components: {
      schemas: {
        Monstruo: {
          type: 'object',
          description: 'Objeto que representa un monstruo registrado en la base de datos',
          properties: {
            id: { type: 'integer', description: 'Identificador único autoincremental', example: 1 },
            nombre: { type: 'string', description: 'Nombre oficial del monstruo', example: 'Rathalos' },
            especie: { type: 'string', description: 'Clasificación biológica del gremio', example: 'Wyvern Volador' },
            peligro: { type: 'integer', minimum: 1, maximum: 10, description: 'Nivel de amenaza (1 a 10 estrellas)', example: 8 },
            elementos: {
              type: 'array',
              description: 'Elementos que utiliza el monstruo al atacar',
              items: { type: 'string' },
              example: ['Fuego']
            },
            debilidades: {
              type: 'array',
              description: 'Elementos a los que el monstruo es vulnerable',
              items: { type: 'string' },
              example: ['Dragón', 'Rayo']
            },
            habitats: {
              type: 'array',
              description: 'Regiones o ecosistemas donde habita',
              items: { type: 'string' },
              example: ['Bosque Primigenio', 'Lecho de los Ancianos']
            },
            descripcion: {
              type: 'string',
              description: 'Descripción ecológica y de combate del monstruo',
              example: 'El Rey de los Cielos. Domina el territorio desde el aire escupiendo llamaradas y atacando con garras venenosas.'
            }
          }
        },
        EnlacesHateoas: {
          type: 'object',
          description: 'Enlaces hipermedia HATEOAS para navegar las acciones disponibles del recurso',
          properties: {
            self: {
              type: 'object',
              properties: {
                href: { type: 'string', example: '/monstruos/1' }
              }
            },
            actualizar: {
              type: 'object',
              properties: {
                href: { type: 'string', example: '/monstruos/1' },
                method: { type: 'string', example: 'PUT' }
              }
            },
            eliminar: {
              type: 'object',
              properties: {
                href: { type: 'string', example: '/monstruos/1' },
                method: { type: 'string', example: 'DELETE' }
              }
            },
            coleccion: {
              type: 'object',
              properties: {
                href: { type: 'string', example: '/monstruos' }
              }
            }
          }
        },
        MonstruoDetalle: {
          allOf: [
            { $ref: '#/components/schemas/Monstruo' },
            {
              type: 'object',
              properties: {
                _links: { $ref: '#/components/schemas/EnlacesHateoas' }
              }
            }
          ]
        },
        MonstruoInput: {
          type: 'object',
          description: 'Payload JSON requerido para dar de alta un nuevo monstruo (POST)',
          required: ['nombre', 'especie', 'peligro', 'descripcion'],
          properties: {
            nombre: { type: 'string', minLength: 3, example: 'Lagiacrus' },
            especie: { type: 'string', minLength: 3, example: 'Leviatán' },
            peligro: { type: 'integer', minimum: 1, maximum: 10, example: 8 },
            elementos: {
              type: 'array',
              items: { type: 'string' },
              example: ['Rayo', 'Agua']
            },
            debilidades: {
              type: 'array',
              items: { type: 'string' },
              example: ['Fuego', 'Dragón']
            },
            habitats: {
              type: 'array',
              items: { type: 'string' },
              example: ['Isla Desierta', 'Bosque Inundado']
            },
            descripcion: {
              type: 'string',
              minLength: 10,
              example: 'El Señor de los Mares. Genera descargas eléctricas con los órganos dorsales de su espalda.'
            }
          }
        },
        MonstruoActualizacionInput: {
          type: 'object',
          description: 'Payload JSON para actualizar uno o varios campos de un monstruo existente (PUT)',
          properties: {
            nombre: { type: 'string', minLength: 3, example: 'Lagiacrus Marmóreo' },
            especie: { type: 'string', minLength: 3, example: 'Leviatán' },
            peligro: { type: 'integer', minimum: 1, maximum: 10, example: 9 },
            elementos: {
              type: 'array',
              items: { type: 'string' },
              example: ['Rayo']
            },
            debilidades: {
              type: 'array',
              items: { type: 'string' },
              example: ['Dragón', 'Fuego']
            },
            habitats: {
              type: 'array',
              items: { type: 'string' },
              example: ['Isla Desierta']
            },
            descripcion: {
              type: 'string',
              minLength: 10,
              example: 'Subespecie rara de Lagiacrus adaptada al combate en tierra firme con potentes descargas eléctricas.'
            }
          }
        },
        RespuestaOperacionMonstruo: {
          type: 'object',
          description: 'Respuesta devuelta al crear o actualizar un monstruo',
          properties: {
            mensaje: {
              type: 'string',
              example: 'Monstruo registrado exitosamente en Supabase'
            },
            datos: {
              $ref: '#/components/schemas/MonstruoDetalle'
            }
          }
        },
        RespuestaEliminacionMonstruo: {
          type: 'object',
          description: 'Respuesta devuelta al eliminar un monstruo del catálogo',
          properties: {
            mensaje: {
              type: 'string',
              example: 'Monstruo con ID 11 eliminado exitosamente'
            },
            eliminado: {
              $ref: '#/components/schemas/Monstruo'
            }
          }
        },
        ErrorValidacion: {
          type: 'object',
          description: 'Respuesta de error 400 cuando el payload no cumple el esquema de validación Zod',
          properties: {
            error: {
              type: 'string',
              example: 'Validación fallida con Zod'
            },
            errores: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  campo: { type: 'string', example: 'peligro' },
                  mensaje: { type: 'string', example: 'El peligro máximo es 10' }
                }
              }
            }
          }
        },
        ErrorMensaje: {
          type: 'object',
          description: 'Respuesta estándar de error para recursos no encontrados o parámetros inválidos',
          properties: {
            error: {
              type: 'string',
              example: 'Monstruo no encontrado'
            }
          }
        }
      }
    }
  },
  apis: [path.join(__dirname, 'routes/*.js').replace(/\\/g, '/')]
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);

// Documentación interactiva con RapiDoc (Estilo Monster Hunter Guild)
app.get('/api-docs', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Monster Hunter Guild API - Documentación</title>
  <script type="module" src="https://unpkg.com/rapidoc/dist/rapidoc-min.js"></script>
  <style>
    body { margin: 0; padding: 0; background-color: #161412; }
    .guild-badge {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 16px 6px 16px;
      color: #fbbf24;
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-weight: 700;
      font-size: 14px;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .guild-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border-radius: 6px;
      background: linear-gradient(135deg, #f59e0b, #b45309);
      color: #161412;
      font-weight: 900;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <rapi-doc
    spec-url="/api-spec"
    theme="dark"
    render-style="read"
    schema-style="table"
    bg-color="#161412"
    text-color="#f3efe6"
    header-color="#1f1b16"
    primary-color="#f59e0b"
    nav-bg-color="#1c1814"
    nav-text-color="#d6d0c4"
    nav-hover-bg-color="#2b2419"
    nav-hover-text-color="#fbbf24"
    nav-accent-color="#f59e0b"
    allow-try="true"
    allow-server-selection="true"
    allow-spec-file-download="true"
    show-header="true"
    show-components="true"
    info-description-headings-in-navbar="true"
    regular-font="'Segoe UI', system-ui, -apple-system, sans-serif"
    mono-font="'Cascadia Code', Consolas, monospace"
  >
    <div slot="nav-logo" class="guild-badge">
      <span class="guild-icon">MH</span>
      <span>Gremio de Cazadores</span>
    </div>
  </rapi-doc>
</body>
</html>`);
});

app.get('/api-spec', (req, res) => res.json(swaggerDocs));

// Ruta raíz informativa
app.get('/', (req, res) => {
  res.json({
    nombre: 'Monster Hunter Guild API - Monstruopedia',
    version: '1.0.0',
    documentacion: '/api-docs',
    especificacionOpenAPI: '/api-spec',
    endpoints: {
      monstruos: '/monstruos'
    }
  });
});

// Rutas principales
app.use('/monstruos', rutasMonstruos);

// Middleware global de manejo de errores
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: 'Error interno del servidor',
    detalle: err.message
  });
});

module.exports = app;
