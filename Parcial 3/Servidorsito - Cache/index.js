const express = require('express');
const { createClient } = require('redis');

const app = express();
const client = createClient();

client.on('error', (err) => console.log('Error de Redis:', err));

app.get('/monstruos', async (req, res) => {
  try {
    const cache = await client.get('monstruos');

    if (cache) {
      return res.json({
        origen: 'CACHE (Redis)',
        datos: JSON.parse(cache)
      });
    }

    const respuesta = await fetch('https://mhw-db.com/monsters');
    const datos = await respuesta.json();

    await client.set('monstruos', JSON.stringify(datos), { EX: 60 });

    res.json({
      origen: 'API Externa',
      datos
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function iniciar() {
  await client.connect();
  app.listen(3000, () => {
    console.log('Servidor corriendo en http://localhost:3000');
  });
}

iniciar();