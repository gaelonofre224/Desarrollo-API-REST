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
 *     tags: [Monstruos]
 *     parameters:
 *       - in: query
 *         name: nombre
 *         schema:
 *           type: string
 *         description: Filtrar por nombre del monstruo (ej. Rathalos)
 *       - in: query
 *         name: especie
 *         schema:
 *           type: string
 *         description: Filtrar por especie (ej. Wyvern Volador, Dragón Anciano)
 *       - in: query
 *         name: elemento
 *         schema:
 *           type: string
 *         description: Filtrar por elemento de ataque (ej. Fuego, Rayo, Agua)
 *       - in: query
 *         name: debilidad
 *         schema:
 *           type: string
 *         description: Filtrar por debilidad elemental (ej. Dragón, Hielo)
 *       - in: query
 *         name: peligro
 *         schema:
 *           type: integer
 *         description: Filtrar por nivel de peligro exacto (1 al 10)
 *     responses:
 *       200:
 *         description: Lista de monstruos obtenida con éxito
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
 *     tags: [Monstruos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID numérico del monstruo
 *     responses:
 *       200:
 *         description: Monstruo encontrado con enlaces HATEOAS
 *       404:
 *         description: Monstruo no encontrado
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
 *     tags: [Monstruos]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MonstruoInput'
 *     responses:
 *       201:
 *         description: Monstruo validado con Zod y creado exitosamente
 *       400:
 *         description: Error de validación con Zod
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
 *     tags: [Monstruos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del monstruo a actualizar
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MonstruoInput'
 *     responses:
 *       200:
 *         description: Monstruo actualizado con éxito
 *       400:
 *         description: Error de validación
 *       404:
 *         description: Monstruo no encontrado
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
 *     tags: [Monstruos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del monstruo a eliminar
 *     responses:
 *       200:
 *         description: Monstruo eliminado exitosamente
 *       404:
 *         description: Monstruo no encontrado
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
