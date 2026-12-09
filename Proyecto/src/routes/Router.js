const express = require('express');
const halson = require('halson');
const router = express.Router();
const supabase = require('../config/supabase');
let monstruosLocales = require('../../Data/monstruos');
const verificarApiKey = require('../middlewares/apiKey');
const {
  esquemaMonstruo,
  esquemaMonstruoActualizacion,
  validar
} = require('../schemas/monstruoSchema');

// Respuesta HATEOAS
const agregarHateoas = (monstruo) => {
  return halson({ ...monstruo })
    .addLink('self', `/monstruos/${monstruo.id}`)
    .addLink('actualizar', { href: `/monstruos/${monstruo.id}`, method: 'PUT' })
    .addLink('eliminar', { href: `/monstruos/${monstruo.id}`, method: 'DELETE' })
    .addLink('coleccion', '/monstruos');
};

// Filtros por query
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
      m.elementos.some(el => el && el.toLowerCase().includes(elemento.toLowerCase()))
    );
  }
  if (debilidad) {
    resultado = resultado.filter(m =>
      Array.isArray(m.debilidades) &&
      m.debilidades.some(deb => deb && deb.toLowerCase().includes(debilidad.toLowerCase()))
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
 *     summary: Consultar todos los monstruos
 *     description: Devuelve la lista de monstruos registrados. Se pueden usar parámetros query para filtrar resultados.
 *     tags: [Monstruos]
 *     parameters:
 *       - in: query
 *         name: nombre
 *         schema:
 *           type: string
 *         description: Nombre del monstruo (ej. Rathalos)
 *       - in: query
 *         name: especie
 *         schema:
 *           type: string
 *         description: Especie del monstruo (ej. Wyvern Volador)
 *       - in: query
 *         name: elemento
 *         schema:
 *           type: string
 *         description: Elemento que usa (ej. Fuego, Rayo)
 *       - in: query
 *         name: debilidad
 *         schema:
 *           type: string
 *         description: Debilidad elemental (ej. Dragón, Hielo)
 *       - in: query
 *         name: peligro
 *         schema:
 *           type: integer
 *         description: Nivel de peligro del 1 al 10
 *     responses:
 *       200:
 *         description: Arreglo de monstruos
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Monstruo'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorServidor'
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
 *     summary: Consultar un monstruo por ID
 *     description: Busca un monstruo por su ID y devuelve sus datos con enlaces HATEOAS.
 *     tags: [Monstruos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del monstruo
 *     responses:
 *       200:
 *         description: Monstruo encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MonstruoDetalle'
 *       400:
 *         description: ID inválido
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
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorServidor'
 */
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({
        status: 400,
        code: 'INVALID_ID',
        error: 'El ID debe ser un número entero'
      });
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
        return res.status(404).json({
          status: 404,
          code: 'RESOURCE_NOT_FOUND',
          error: 'Monstruo no encontrado'
        });
      }
    }

    const monstruo = monstruosLocales.find(m => m.id === id);
    if (!monstruo) {
      return res.status(404).json({
        status: 404,
        code: 'RESOURCE_NOT_FOUND',
        error: 'Monstruo no encontrado'
      });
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
 *     summary: Alta de monstruo
 *     description: Requiere API Key en el header x-api-key. Valida los datos enviados en el body con Zod y guarda el monstruo en Supabase.
 *     tags: [Monstruos]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       description: Datos del monstruo a registrar
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MonstruoInput'
 *     responses:
 *       201:
 *         description: Monstruo creado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaOperacionMonstruo'
 *       400:
 *         description: Error de validación en los datos enviados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorValidacion'
 *       401:
 *         description: API Key faltante o inválida
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorNoAutorizado'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorServidor'
 */
router.post('/', verificarApiKey, validar(esquemaMonstruo), async (req, res, next) => {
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
 *     summary: Actualizar monstruo por ID
 *     description: Requiere API Key en el header x-api-key. Modifica los datos de un monstruo existente según su ID.
 *     tags: [Monstruos]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del monstruo a modificar
 *     requestBody:
 *       required: true
 *       description: Campos del monstruo a actualizar
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MonstruoActualizacionInput'
 *     responses:
 *       200:
 *         description: Monstruo actualizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaOperacionMonstruo'
 *       400:
 *         description: Error de validación o ID inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorValidacion'
 *       401:
 *         description: API Key faltante o inválida
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorNoAutorizado'
 *       404:
 *         description: Monstruo no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorMensaje'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorServidor'
 */
router.put('/:id', verificarApiKey, validar(esquemaMonstruoActualizacion), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({
        status: 400,
        code: 'INVALID_ID',
        error: 'El ID debe ser un número entero'
      });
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
        return res.status(404).json({
          status: 404,
          code: 'RESOURCE_NOT_FOUND',
          error: 'Monstruo no encontrado'
        });
      }
    }

    const indice = monstruosLocales.findIndex(m => m.id === id);
    if (indice === -1) {
      return res.status(404).json({
        status: 404,
        code: 'RESOURCE_NOT_FOUND',
        error: 'Monstruo no encontrado'
      });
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
 *     summary: Eliminar monstruo por ID
 *     description: Requiere API Key en el header x-api-key. Borra un monstruo de la base de datos usando su ID.
 *     tags: [Monstruos]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del monstruo a eliminar
 *     responses:
 *       200:
 *         description: Monstruo eliminado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RespuestaEliminacionMonstruo'
 *       400:
 *         description: ID inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorMensaje'
 *       401:
 *         description: API Key faltante o inválida
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorNoAutorizado'
 *       404:
 *         description: Monstruo no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorMensaje'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorServidor'
 */
router.delete('/:id', verificarApiKey, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({
        status: 400,
        code: 'INVALID_ID',
        error: 'El ID debe ser un número entero'
      });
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
        return res.status(404).json({
          status: 404,
          code: 'RESOURCE_NOT_FOUND',
          error: 'Monstruo no encontrado'
        });
      }
    }

    const indice = monstruosLocales.findIndex(m => m.id === id);
    if (indice === -1) {
      return res.status(404).json({
        status: 404,
        code: 'RESOURCE_NOT_FOUND',
        error: 'Monstruo no encontrado'
      });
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
