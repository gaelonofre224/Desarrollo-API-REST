const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const swaggerJsDoc = require('swagger-jsdoc');
const rutasMonstruos = require('./routes/Router');

const PORT = process.env.PORT || 8082;
const BASEURL = process.env.RAILWAY_PUBLIC_DOMAIN
  ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
  : `http://localhost:${PORT}`;

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

const readmePath = path.join(__dirname, '..', 'README.md');
const readmeFile = fs.existsSync(readmePath)
  ? fs.readFileSync(readmePath, { encoding: 'utf8', flag: 'r' })
  : 'Documentación de la API Monstruopedia';

// Configuración OpenAPI / Swagger
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Monstruopedia - Monster Hunter',
      version: '1.0.0',
      description: readmeFile,
      contact: {
        name: 'Gael Onofre García'
      }
    },
    servers: [{ url: BASEURL }],
    tags: [
      {
        name: 'Monstruos',
        description: 'Catálogo de monstruos'
      }
    ],
    components: {
      schemas: {
        Monstruo: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nombre: { type: 'string', example: 'Rathalos' },
            especie: { type: 'string', example: 'Wyvern Volador' },
            peligro: { type: 'integer', minimum: 1, maximum: 10, example: 8 },
            elementos: {
              type: 'array',
              items: { type: 'string' },
              example: ['Fuego']
            },
            debilidades: {
              type: 'array',
              items: { type: 'string' },
              example: ['Dragón', 'Rayo']
            },
            habitats: {
              type: 'array',
              items: { type: 'string' },
              example: ['Bosque Primigenio', 'Lecho de los Ancianos']
            },
            descripcion: {
              type: 'string',
              example: 'El Rey de los Cielos. Domina el territorio desde el aire escupiendo llamaradas.'
            }
          }
        },
        EnlacesHateoas: {
          type: 'object',
          properties: {
            self: {
              type: 'object',
              properties: { href: { type: 'string', example: '/monstruos/1' } }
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
              properties: { href: { type: 'string', example: '/monstruos' } }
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
          required: ['nombre', 'especie', 'peligro', 'descripcion'],
          properties: {
            nombre: { type: 'string', example: 'Lagiacrus' },
            especie: { type: 'string', example: 'Leviatán' },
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
              example: 'Genera descargas eléctricas con los órganos dorsales de su espalda.'
            }
          }
        },
        MonstruoActualizacionInput: {
          type: 'object',
          properties: {
            nombre: { type: 'string', example: 'Lagiacrus' },
            especie: { type: 'string', example: 'Leviatán' },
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
              example: 'Subespecie adaptada al combate en tierra firme con descargas eléctricas.'
            }
          }
        },
        RespuestaOperacionMonstruo: {
          type: 'object',
          properties: {
            mensaje: { type: 'string', example: 'Monstruo registrado exitosamente en Supabase' },
            datos: { $ref: '#/components/schemas/MonstruoDetalle' }
          }
        },
        RespuestaEliminacionMonstruo: {
          type: 'object',
          properties: {
            mensaje: { type: 'string', example: 'Monstruo con ID 11 eliminado exitosamente' },
            eliminado: { $ref: '#/components/schemas/Monstruo' }
          }
        },
        ErrorValidacion: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Validación fallida con Zod' },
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
          properties: {
            error: { type: 'string', example: 'Monstruo no encontrado' }
          }
        }
      }
    }
  },
  apis: [path.join(__dirname, 'routes/*.js').replace(/\\/g, '/')]
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);

// Documentación con RapiDoc
app.get('/api-docs', (req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>API Monstruopedia - Docs</title>
  <script type="module" src="https://unpkg.com/rapidoc/dist/rapidoc-min.js"></script>
</head>
<body>
  <rapi-doc
    spec-url="/api-spec"
    theme="dark"
    render-style="read"
    schema-style="table"
    primary-color="#f59e0b"
    allow-try="true"
    allow-spec-file-download="true"
  > </rapi-doc>
</body>
</html>`);
});

app.get('/api-spec', (req, res) => res.json(swaggerDocs));

app.get('/', (req, res) => {
  res.json({
    mensaje: 'API Monstruopedia activa',
    documentacion: '/api-docs',
    openapi: '/api-spec',
    monstruos: '/monstruos'
  });
});

// Rutas
app.use('/monstruos', rutasMonstruos);

// Manejo de errores
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: 'Error en el servidor',
    detalle: err.message
  });
});

module.exports = app;
