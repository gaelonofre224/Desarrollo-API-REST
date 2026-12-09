const { z } = require('zod');

const esquemaMonstruo = z.object({
  nombre: z.string({
    required_error: "El nombre es obligatorio",
    invalid_type_error: "El nombre debe ser una cadena de texto"
  }).min(3, "El nombre debe tener al menos 3 caracteres"),

  especie: z.string({
    required_error: "La especie es obligatoria",
    invalid_type_error: "La especie debe ser una cadena de texto"
  }).min(3, "La especie debe tener al menos 3 caracteres"),

  peligro: z.number({
    required_error: "El nivel de peligro es obligatorio",
    invalid_type_error: "El nivel de peligro debe ser un número entero"
  }).int().min(1, "El peligro mínimo es 1").max(10, "El peligro máximo es 10"),

  elementos: z.array(z.string(), {
    invalid_type_error: "Los elementos deben ser un arreglo de textos"
  }).optional().default(["Ninguno"]),

  debilidades: z.array(z.string(), {
    invalid_type_error: "Las debilidades deben ser un arreglo de textos"
  }).optional().default([]),

  habitats: z.array(z.string(), {
    invalid_type_error: "Los hábitats deben ser un arreglo de textos"
  }).optional().default([]),

  descripcion: z.string({
    required_error: "La descripción es obligatoria",
    invalid_type_error: "La descripción debe ser una cadena de texto"
  }).min(10, "La descripción debe tener al menos 10 caracteres")
});

const esquemaMonstruoActualizacion = esquemaMonstruo.partial();

const validar = (schema) => (req, res, next) => {
  const resultado = schema.safeParse(req.body);

  if (!resultado.success) {
    const errores = resultado.error.issues.map(err => ({
      campo: err.path.join('.'),
      mensaje: err.message
    }));
    return res.status(400).json({
      status: 400,
      code: "VALIDATION_ERROR",
      error: "Validación fallida con Zod",
      errores
    });
  }

  req.body = resultado.data;
  next();
};

module.exports = {
  esquemaMonstruo,
  esquemaMonstruoActualizacion,
  validar
};
