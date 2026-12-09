require('dotenv').config();

const verificarApiKey = (req, res, next) => {
  const apiKeyCliente = req.headers['x-api-key'] || req.query['x-api-key'];
  const apiKeyServidor = process.env.API_KEY || 'mh-gremio-2026';

  if (!apiKeyCliente || apiKeyCliente !== apiKeyServidor) {
    return res.status(401).json({
      status: 401,
      code: 'UNAUTHORIZED_API_KEY',
      error: 'Acceso no autorizado',
      mensaje: 'Debes enviar una API Key válida en el header x-api-key.'
    });
  }

  next();
};

module.exports = verificarApiKey;
