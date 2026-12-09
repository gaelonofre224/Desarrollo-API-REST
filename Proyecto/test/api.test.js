const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');

const API_KEY = process.env.API_KEY || 'mh-gremio-2026';

test('GET /monstruos', async () => {
  const res = await request(app)
    .get('/monstruos')
    .expect(200)
    .expect('Content-Type', /json/);

  assert.strictEqual(Array.isArray(res.body), true);
  assert.strictEqual(res.body.length > 0, true);
});

test('GET /monstruos con filtro', async () => {
  const res = await request(app)
    .get('/monstruos?nombre=Barroth')
    .expect(200)
    .expect('Content-Type', /json/);

  assert.strictEqual(Array.isArray(res.body), true);
  assert.strictEqual(res.body.length > 0, true);
});

test('GET /monstruos/1 con HATEOAS', async () => {
  const res = await request(app)
    .get('/monstruos/1')
    .expect(200)
    .expect('Content-Type', /json/);

  assert.ok(res.body._links);
});

test('Error 401 sin API Key', async () => {
  const res = await request(app)
    .post('/monstruos')
    .send({ nombre: 'Rathalos Prueba' })
    .expect(401)
    .expect('Content-Type', /json/);

  assert.strictEqual(res.body.code, 'UNAUTHORIZED_API_KEY');
});

test('Error 400 validacion Zod', async () => {
  const res = await request(app)
    .post('/monstruos')
    .set('x-api-key', API_KEY)
    .send({ nombre: 'A', peligro: 99 })
    .expect(400)
    .expect('Content-Type', /json/);

  assert.strictEqual(Array.isArray(res.body.errores), true);
});

test('Error 404 no encontrado', async () => {
  await request(app)
    .get('/monstruos/99999')
    .expect(404)
    .expect('Content-Type', /json/);
});

test('POST, PUT y DELETE /monstruos con API Key', async () => {
  const postRes = await request(app)
    .post('/monstruos')
    .set('x-api-key', API_KEY)
    .send({
      nombre: 'Lagiacrus Prueba',
      especie: 'Leviatán',
      peligro: 8,
      elementos: ['Rayo', 'Agua'],
      debilidades: ['Fuego', 'Dragón'],
      habitats: ['Isla Desierta'],
      descripcion: 'Genera descargas eléctricas con sus órganos dorsales.'
    })
    .expect(201);

  const idCreado = postRes.body.datos.id;

  const putRes = await request(app)
    .put(`/monstruos/${idCreado}`)
    .set('x-api-key', API_KEY)
    .send({ peligro: 9 })
    .expect(200);

  assert.strictEqual(putRes.body.datos.peligro, 9);

  await request(app)
    .delete(`/monstruos/${idCreado}`)
    .set('x-api-key', API_KEY)
    .expect(200);
});
