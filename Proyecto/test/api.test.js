const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');

test('GET /monstruos responde 200 y entrega arreglo JSON con monstruos', async () => {
  const res = await request(app)
    .get('/monstruos')
    .expect(200)
    .expect('Content-Type', /json/);

  assert.strictEqual(Array.isArray(res.body), true);
  assert.strictEqual(res.body.length > 0, true);
  assert.strictEqual(res.body[0].nombre, 'Rathalos');
  assert.ok(Array.isArray(res.body[0].debilidades), 'El monstruo debe incluir sus debilidades');
});

test('GET /monstruos?elemento=Fuego filtra monstruos por elemento', async () => {
  const res = await request(app)
    .get('/monstruos?elemento=Fuego')
    .expect(200)
    .expect('Content-Type', /json/);

  assert.strictEqual(Array.isArray(res.body), true);
  assert.strictEqual(res.body.length > 0, true);
  assert.strictEqual(
    res.body.every(m => m.elementos.some(e => e.toLowerCase().includes('fuego'))),
    true
  );
});

test('GET /monstruos/1 devuelve a Rathalos con enlaces HATEOAS (_links)', async () => {
  const res = await request(app)
    .get('/monstruos/1')
    .expect(200)
    .expect('Content-Type', /json/);

  assert.strictEqual(res.body.nombre, 'Rathalos');
  assert.ok(res.body._links, 'Debe incluir objeto _links de HATEOAS');
  assert.strictEqual(res.body._links.self.href, '/monstruos/1');
});

test('POST /monstruos con datos inválidos devuelve 400 por validación de Zod', async () => {
  const res = await request(app)
    .post('/monstruos')
    .send({ nombre: 'A', peligro: 99 })
    .expect(400)
    .expect('Content-Type', /json/);

  assert.strictEqual(res.body.error, 'Validación fallida con Zod');
  assert.strictEqual(Array.isArray(res.body.errores), true);
});

test('Ciclo CRUD completo: POST, PUT y DELETE de un monstruo', async () => {
  // 1. Crear monstruo (POST)
  const nuevoMonstruo = {
    nombre: 'Lagiacrus',
    especie: 'Leviatán',
    peligro: 8,
    elementos: ['Rayo', 'Agua'],
    debilidades: ['Fuego', 'Dragón'],
    habitats: ['Isla Desierta', 'Bosque Inundado'],
    descripcion: 'El Señor de los Mares. Genera descargas eléctricas con sus órganos dorsales.'
  };

  const postRes = await request(app)
    .post('/monstruos')
    .send(nuevoMonstruo)
    .expect(201)
    .expect('Content-Type', /json/);

  const idCreado = postRes.body.datos.id;
  assert.ok(idCreado, 'El monstruo creado debe tener un ID asignado');
  assert.strictEqual(postRes.body.datos.nombre, 'Lagiacrus');

  // 2. Actualizar monstruo (PUT)
  const putRes = await request(app)
    .put(`/monstruos/${idCreado}`)
    .send({ peligro: 9 })
    .expect(200)
    .expect('Content-Type', /json/);

  assert.strictEqual(putRes.body.datos.peligro, 9);

  // 3. Eliminar monstruo (DELETE) para dejar la base de datos limpia
  await request(app)
    .delete(`/monstruos/${idCreado}`)
    .expect(200);
});
