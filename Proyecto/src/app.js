const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const swaggerUI = require('swagger-ui-express');
const swaggerJsDoc = require('swagger-jsdoc');
const rutasMonstruos = require('./routes/Router');

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Monster Hunter Guild API - Monstruopedia',
      version: '1.0.0',
      description: 'Biblioteca REST API del Gremio de Cazadores para consultar, filtrar, registrar, actualizar y eliminar monstruos con sus elementos, debilidades, hábitats y nivel de peligro.'
    },
    servers: [
      {
        url: '/',
        description: 'Servidor actual (Local o Nube)'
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
              example: 'El Señor de los Mares. Genera descargas eléctricas con los órganos dorsales de su espalda.'
            }
          }
        }
      }
    }
  },
  apis: [path.join(__dirname, 'routes/*.js').replace(/\\/g, '/')]
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocs));
app.get('/api-spec', (req, res) => res.json(swaggerDocs));

// Ruta raíz informativa
app.get('/', (req, res) => {
  res.json({
    nombre: 'Monster Hunter Guild API - Monstruopedia',
    version: '1.0.0',
    documentacion: '/api-docs',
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
