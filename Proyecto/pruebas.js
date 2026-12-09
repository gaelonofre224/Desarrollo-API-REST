const URL_API = 'https://desarrollo-api-rest-production.up.railway.app/monstruos';
const API_KEY = 'mh-gremio-2026';

async function ejecutarPruebas() {
  // GET filtro
  let res = await fetch(`${URL_API}?nombre=Barroth`);
  console.log('GET filtro:', res.status, await res.json());

  // GET por ID
  res = await fetch(`${URL_API}/102`);
  console.log('GET por ID:', res.status, await res.json());

  // Error 401
  res = await fetch(URL_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre: 'Rathalos Prueba' })
  });
  console.log('Error 401:', res.status, await res.json());

  // POST
  res = await fetch(URL_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({
      nombre: 'Rathalos Prueba',
      especie: 'Desconocida',
      peligro: 8,
      elementos: ['Ninguno'],
      debilidades: ['Fuego', 'Dragón'],
      habitats: ['Monte Cielo'],
      descripcion: 'Monstruo cubierto de escamas negras que propaga el virus Furor.'
    })
  });
  const creado = await res.json();
  console.log('POST:', res.status, creado);
  const id = creado.datos.id;

  // PUT
  res = await fetch(`${URL_API}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ peligro: 9 })
  });
  console.log('PUT:', res.status, await res.json());

  // DELETE
  res = await fetch(`${URL_API}/${id}`, {
    method: 'DELETE',
    headers: { 'x-api-key': API_KEY }
  });
  console.log('DELETE:', res.status, await res.json());

  // Error 400
  res = await fetch(URL_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ nombre: 'A', peligro: 50 })
  });
  console.log('Error 400:', res.status, await res.json());

  // Error 404
  res = await fetch(`${URL_API}/99999`);
  console.log('Error 404:', res.status, await res.json());
}

ejecutarPruebas();
