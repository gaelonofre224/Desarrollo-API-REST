require('dotenv').config();
const fs = require('fs');
const path = require('path');
const https = require('https');
const app = require('./src/app');

const PORT = process.env.PORT || 8082;

if (require.main === module) {
  const keyPath = path.join(__dirname, 'key.pem');
  const certPath = path.join(__dirname, 'cert.pem');

  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    const opcionesHttps = {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath)
    };
    https.createServer(opcionesHttps, app).listen(PORT, () => {
      console.log(`Servidor HTTPS activo en: https://localhost:${PORT}`);
      console.log(`Documentacion Swagger: https://localhost:${PORT}/api-docs`);
    });
  } else {
    app.listen(PORT, () => {
      console.log(`Servidor HTTP activo en: http://localhost:${PORT}`);
      console.log(`Documentacion Swagger: http://localhost:${PORT}/api-docs`);
    });
  }
}

module.exports = app;
