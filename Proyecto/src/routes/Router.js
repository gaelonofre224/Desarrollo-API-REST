const express = require('express');
const halson = require('halson');
const router = express.Router();
const supabase = require('../config/supabase');
let monstruosLocales = require('../../Data/monstruos');
const {
  esquemaMonstruo,
  esquemaMonstruoActualizacion,
  validar
} = require('../schemas/monstruoSchema');

// Función auxiliar para agregar enlaces HATEOAS (Nivel 3 REST)
const agregarHateoas = (monstruo) => {
  return halson({ ...monstruo })
    .addLink('self', `/monstruos/${monstruo.id}`)
    .addLink('actualizar', { href: `/monstruos/${monstruo.id}`, method: 'PUT' })
    .addLink('eliminar', { href: `/monstruos/${monstruo.id}`, method: 'DELETE' })
    .addLink('coleccion', '/monstruos');
};

// Función auxiliar para filtrar lista de monstruos por query params
const aplicarFiltros = (lista, query) => {
  let resultado = [...lista];
  const { especie, elemento, debilidad, peligro, nombre } = query;

  if (nombre) {
    resultado = resultado.filter(m =>
      m.nombre && m.nombre.toLowerCase().includes(nombre.toLowerCase())
    );
  }
  if (especie) {
    resultado = resultado.filter(m =>
      m.especie && m.especie.toLowerCase().includes(especie.toLowerCase())
    );
  }
  if (elemento) {
    resultado = resultado.filter(m =>
      Array.isArray(m.elementos) &&
      m.elementos.some(el => el.toLowerCase().includes(elemento.toLowerCase()))
    );
  }
  if (debilidad) {
    resultado = resultado.filter(m =>
      Array.isArray(m.debilidades) &&
      m.debilidades.some(deb => deb.toLowerCase().includes(debilidad.toLowerCase()))
    );
  }
  if (peligro) {
    const nivel = parseInt(peligro, 10);
    if (!Number.isNaN(nivel)) {
      resultado = resultado.filter(m => m.peligro === nivel);
    }
  }

  return resultado;
};

/**
 * @swagger
 * /monstruos:
 *   get:
 *     summary: Obtener catálogo completo de monstruos (con filtros opcionales)
 *     description: |
 *       Devuelve un arreglo JSON con los monstruos registrados en la base de datos.
 *       Permite combinar parámetros *query string* para filtrar por nombre, especie, elemento, debilidad o nivel de peligro.
 *
 *       #### **Ejemplo con cURL**
 *       ```bash
 *       curl -X GET "http://localhost:8082/monstruos?elemento=Fuego"
 *       ```
 *     tags: [Monstruos]
 *     parameters:
 *       - in: query
 *         name: nombre
 *         required: false
 *         schema:
 *           type: string
 *         description: Filtrar por coincidencia parcial en el nombre (ej. Rathalos)
 *       - in: query
 *         name: especie
 *         required: false
 *         schema:
 *           type: string
 *         description: Filtrar por especie (ej. Wyvern Volador, Dragón Anciano, Leviatán)
 *       - in: query
 *         name: elemento
 *         required: false
 *         schema:
 *           type: string
 *         description: Filtrar por elemento de ataque (ej. Fuego, Rayo, Agua, Hielo)
 *       - in: query
 *         name: debilidad
 *         required: false
 *         schema:
 *           type: string
 *         description: Filtrar por debilidad elemental (ej. Dragón, Rayo, Hielo)
 *       - in: query
 *         name: peligro
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 10
 *         description: Filtrar por nivel de peligro exacto (1 al 10)
 *     responses:
 *       200:
 *         description: Arreglo de objetos Monstruo obtenido exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Monstruo'
 */
router.get('/', async (req, res, next) => {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('monstruos')
        .select('*')
        .order('id', { ascending: true });

      if (!error && data) {
        const filtrados = aplicarFiltros(data, req.query);
        return res.status(200).json(filtrados);
      }
    }

    const filtrados = aplicarFiltros(monstruosLocales, req.query);
    return res.status(200).json(filtrados);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /monstruos/{id}:
 *   get:
 *     summary: Obtener detalle de un monstruo por ID (incluye enlaces HATEOAS)
 *     description: |
 *       Busca un monstruo por su identificador numérico de ruta (`id`) y responde con sus atributos junto con enlaces hipermedia `_links`.
 *     tags: [Monstruos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *         description: ID numérico del monstruo a consultar
 *     responses:
 *       200:
 *         description: Monstruo encontrado con enlaces HATEOAS
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MonstruoDetalle'
 *       400:
 *         description: El parámetro ID proporcionado no es un número entero válido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorMensaje'
 *       404:
 *         description: Monstruo no encontrado en la base de datos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorMensaje'
 */
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'El ID debe ser un número entero' });
    }

    if (supabase) {
      const { data, error } = await supabase
        .from('monstruos')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!error && data) {
        return res.status(200).json(agregarHateoas(data));
      }
      if (!error && !data) {
        return res.status(404).json({ error: 'Monstruo no encontrado' });
      }
    }

    const monstruo = monstruosLocales.find(m => m.id === id);
    if (!monstruo) {
      return res.status(404).json({ error: 'Monstruo no encontrado' });
    }

    return res.status(200).json(agregarHateoas(monstruo));
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /monstruos:
 *   post:
 *     summary: Registrar un nuevo monstruo en la biblioteca
 *     description: |
 *       Recibe un payload JSON (`MonstruoInput`), lo valida mediante **Zod** e inserta el nuevo registro en Supabase.
 *     tags: [Monstruos]
 *     requestBody:
 *       required: true
 *       description: Objeto JSON con los datos del monstruo a registrar
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MonstruoInput'
 *     responses:
 *       201:
 *         description: Monstruo validado con Zod y creado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaOperacionMonstruo'
 *       400:
 *         description: Error de validación en los campos enviados en el payload
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorValidacion'
 */
router.post('/', validar(esquemaMonstruo), async (req, res, next) => {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('monstruos')
        .insert([req.body])
        .select()
        .single();

      if (!error && data) {
        return res.status(201).json({
          mensaje: 'Monstruo registrado exitosamente en Supabase',
          datos: agregarHateoas(data)
        });
      }
    }

    const nuevoId = monstruosLocales.length > 0
      ? Math.max(...monstruosLocales.map(m => m.id)) + 1
      : 1;
    const nuevoMonstruo = { id: nuevoId, ...req.body };
    monstruosLocales.push(nuevoMonstruo);

    return res.status(201).json({
      mensaje: 'Monstruo registrado exitosamente',
      datos: agregarHateoas(nuevoMonstruo)
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /monstruos/{id}:
 *   put:
 *     summary: Actualizar los datos de un monstruo existente
 *     description: |
 *       Actualiza uno o varios atributos de un monstruo identificado por `id` en la ruta.
 *     tags: [Monstruos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *         description: ID numérico del monstruo a actualizar
 *     requestBody:
 *       required: true
 *       description: Objeto JSON con los campos del monstruo que se desean modificar
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MonstruoActualizacionInput'
 *     responses:
 *       200:
 *         description: Monstruo actualizado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaOperacionMonstruo'
 *       400:
 *         description: ID inválido o error de validación con Zod
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorValidacion'
 *       404:
 *         description: Monstruo no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorMensaje'
 */
router.put('/:id', validar(esquemaMonstruoActualizacion), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'El ID debe ser un número entero' });
    }

    if (supabase) {
      const { data, error } = await supabase
        .from('monstruos')
        .update(req.body)
        .eq('id', id)
        .select()
        .maybeSingle();

      if (!error && data) {
        return res.status(200).json({
          mensaje: `Monstruo con ID ${id} actualizado exitosamente`,
          datos: agregarHateoas(data)
        });
      }
      if (!error && !data) {
        return res.status(404).json({ error: 'Monstruo no encontrado' });
      }
    }

    const indice = monstruosLocales.findIndex(m => m.id === id);
    if (indice === -1) {
      return res.status(404).json({ error: 'Monstruo no encontrado' });
    }

    monstruosLocales[indice] = { ...monstruosLocales[indice], ...req.body, id };
    return res.status(200).json({
      mensaje: `Monstruo con ID ${id} actualizado exitosamente`,
      datos: agregarHateoas(monstruosLocales[indice])
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /monstruos/{id}:
 *   delete:
 *     summary: Eliminar un monstruo de la biblioteca
 *     description: |
 *       Elimina permanentemente un monstruo de la base de datos según su parámetro de ruta `id` y devuelve el registro eliminado.
 *     tags: [Monstruos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 11
 *         description: ID numérico del monstruo a eliminar
 *     responses:
 *       200:
 *         description: Monstruo eliminado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaEliminacionMonstruo'
 *       400:
 *         description: El parámetro ID no es un número entero válido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorMensaje'
 *       404:
 *         description: Monstruo no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorMensaje'
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'El ID debe ser un número entero' });
    }

    if (supabase) {
      const { data, error } = await supabase
        .from('monstruos')
        .delete()
        .eq('id', id)
        .select()
        .maybeSingle();

      if (!error && data) {
        return res.status(200).json({
          mensaje: `Monstruo con ID ${id} eliminado exitosamente`,
          eliminado: data
        });
      }
      if (!error && !data) {
        return res.status(404).json({ error: 'Monstruo no encontrado' });
      }
    }

    const indice = monstruosLocales.findIndex(m => m.id === id);
    if (indice === -1) {
      return res.status(404).json({ error: 'Monstruo no encontrado' });
    }

    const [eliminado] = monstruosLocales.splice(indice, 1);
    return res.status(200).json({
      mensaje: `Monstruo con ID ${id} eliminado exitosamente`,
      eliminado
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
