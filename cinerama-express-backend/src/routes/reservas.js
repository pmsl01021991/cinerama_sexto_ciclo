import express from "express";
import { pool } from "../db.js";

const router = express.Router();

// 📌 OBTENER FUNCIONES DISPONIBLES PARA LA CARTELERA
router.get("/funciones", async (req, res) => {
    try {
        const { cine } = req.query;

        if (!cine) {
            return res.status(400).json({
                error: "Debe indicar el cine."
            });
        }

        // 1. Obtener el ID real del cine
        const [cines] = await pool.execute(
            `
            SELECT id, nombre
            FROM cines
            WHERE TRIM(UPPER(nombre)) = TRIM(UPPER(?))
              AND activo = 1
            LIMIT 1
            `,
            [cine]
        );

        if (cines.length === 0) {
            console.log("❌ No se encontró el cine.");
            return res.json([]);
        }

        const cineId = cines[0].id;

        // 2. Obtener las funciones mediante cine_id
        const [rows] = await pool.execute(
            `
            SELECT
                f.id,
                c.nombre AS cine,
                p.codigo AS pelicula_codigo,
                p.titulo AS pelicula_titulo,
                f.tipo_cine,
                f.sala,
                f.fecha,
                f.hora,
                f.precio
            FROM funciones f
            INNER JOIN cines c
                ON c.id = f.cine_id
            INNER JOIN peliculas p
                ON p.id = f.pelicula_id
            WHERE f.cine_id = ?
            ORDER BY f.fecha ASC, f.hora ASC
            `,
            [cineId]
        );

        res.json(rows);

    } catch (error) {
        console.error("❌ Error obteniendo funciones:", error);

        res.status(500).json({
            error: "Error obteniendo funciones."
        });
    }
});



/**
 * GET /api/reservas/:id
 */
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await pool.execute(
      "SELECT * FROM reservas WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Reserva no encontrada" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("Error al obtener reserva:", err);
    res.status(500).json({ error: "Error al obtener la reserva" });
  }
});



/* ======================================================
   💳 PROCESAR PAGO DESDE LA APP
   PUT /api/reservas/:id/pagar
   ====================================================== */

router.put("/:id/pagar", async (req, res) => {
  const { id } = req.params;

  const {
    nombre_cliente,
    correo_cliente,
    metodo_pago,
    billetera,
    tipo_documento,
    numero_documento,
    telefono,
    monto_total,
    productos,
  } = req.body;

  // =====================================================
  // VALIDACIONES
  // =====================================================

  if (!nombre_cliente || !correo_cliente) {
    return res.status(400).json({
      error: "Nombre y correo son obligatorios",
    });
  }

  if (!["tarjeta", "billetera"].includes(metodo_pago)) {
    return res.status(400).json({
      error: "Método de pago inválido",
    });
  }

  if (
    metodo_pago === "billetera" &&
    !["Yape", "Plin"].includes(billetera)
  ) {
    return res.status(400).json({
      error: "Billetera inválida",
    });
  }

  let conn;

  try {
    conn = await pool.getConnection();

    await conn.beginTransaction();

    // =====================================================
    // 1. COMPROBAR QUE LA RESERVA EXISTE
    // =====================================================

    const [[reserva]] = await conn.execute(
      `SELECT *
       FROM reservas
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!reserva) {
      await conn.rollback();

      return res.status(404).json({
        error: "Reserva no encontrada",
      });
    }

    if (reserva.estado === "PAGADO") {
      await conn.rollback();

      return res.status(409).json({
        error: "Esta reserva ya fue pagada",
      });
    }

    if (reserva.estado === "CANCELADO") {
      await conn.rollback();

      return res.status(409).json({
        error: "Esta reserva está cancelada",
      });
    }

    // =====================================================
    // 2. ACTUALIZAR DATOS DEL CLIENTE Y PAGO
    // =====================================================

    await conn.execute(
      `UPDATE reservas
       SET nombre_cliente = ?,
           correo_cliente = ?,
           metodo_pago = ?,
           billetera = ?,
           estado = 'PAGADO'
       WHERE id = ?`,
      [
        nombre_cliente.trim(),
        correo_cliente.trim(),
        metodo_pago,
        metodo_pago === "billetera"
          ? billetera
          : null,
        id,
      ]
    );

    // =====================================================
    // 3. GUARDAR PRODUCTOS
    // =====================================================

    await conn.execute(
      `DELETE FROM productos_reserva
       WHERE reserva_id = ?`,
      [id]
    );

    if (Array.isArray(productos)) {
      for (const producto of productos) {
        const productoId = Number(
          producto.producto_id
        );

        const cantidad = Number(
          producto.cantidad
        );

        if (
          !Number.isInteger(productoId) ||
          productoId <= 0 ||
          !Number.isInteger(cantidad) ||
          cantidad <= 0
        ) {
          throw new Error(
            "Producto o cantidad inválida"
          );
        }

        // Obtenemos el precio REAL desde MySQL.
        // No confiamos en el precio enviado por la app.

        const [[productoBD]] = await conn.execute(
          `SELECT id, precio
           FROM productos
           WHERE id = ?
             AND activo = 1`,
          [productoId]
        );

        if (!productoBD) {
          throw new Error(
            `Producto ${productoId} no encontrado`
          );
        }

        const subtotal =
          Number(productoBD.precio) * cantidad;

        await conn.execute(
          `INSERT INTO productos_reserva
           (
             reserva_id,
             producto_id,
             cantidad,
             subtotal
           )
           VALUES (?, ?, ?, ?)`,
          [
            id,
            productoId,
            cantidad,
            subtotal,
          ]
        );
      }
    }

    // =====================================================
    // 4. GUARDAR / BUSCAR CLIENTE
    // =====================================================

    let clienteId = null;

    const [[clienteExistente]] =
      await conn.execute(
        `SELECT id
         FROM clientes
         WHERE correo = ?
         LIMIT 1`,
        [correo_cliente.trim()]
      );

    if (clienteExistente) {
      clienteId = clienteExistente.id;

      await conn.execute(
        `UPDATE clientes
         SET nombre = ?,
             tipo_documento = ?,
             numero_documento = ?,
             telefono = ?
         WHERE id = ?`,
        [
          nombre_cliente.trim(),
          tipo_documento || null,
          numero_documento || null,
          telefono || null,
          clienteId,
        ]
      );
    } else {
      const [resultadoCliente] =
        await conn.execute(
          `INSERT INTO clientes
           (
             nombre,
             correo,
             tipo_documento,
             numero_documento,
             telefono
           )
           VALUES (?, ?, ?, ?, ?)`,
          [
            nombre_cliente.trim(),
            correo_cliente.trim(),
            tipo_documento || null,
            numero_documento || null,
            telefono || null,
          ]
        );

      clienteId =
        resultadoCliente.insertId;
    }

    // =====================================================
    // 5. OBTENER MÉTODO DE PAGO
    // =====================================================

    const [[metodoBD]] =
      await conn.execute(
        `SELECT id
         FROM metodos_pago
         WHERE nombre = ?
         LIMIT 1`,
        [metodo_pago]
      );

    if (!metodoBD) {
      throw new Error(
        "Método de pago no encontrado en MySQL"
      );
    }

    // =====================================================
    // 6. OBTENER BILLETERA
    // =====================================================

    let billeteraId = null;

    if (metodo_pago === "billetera") {
      const [[billeteraBD]] =
        await conn.execute(
          `SELECT id
           FROM billeteras
           WHERE nombre = ?
           LIMIT 1`,
          [billetera]
        );

      if (!billeteraBD) {
        throw new Error(
          "Billetera no encontrada en MySQL"
        );
      }

      billeteraId = billeteraBD.id;
    }

    // =====================================================
    // 7. CALCULAR TOTAL REAL DESDE MYSQL
    // =====================================================

    const [[totalProductosBD]] =
      await conn.execute(
        `SELECT
           COALESCE(SUM(subtotal), 0)
           AS total_productos
         FROM productos_reserva
         WHERE reserva_id = ?`,
        [id]
      );

    const totalReal =
      Number(reserva.monto_entradas || 0) +
      Number(
        totalProductosBD.total_productos || 0
      );

    // =====================================================
    // 8. REGISTRAR PAGO
    // =====================================================

    await conn.execute(
      `INSERT INTO pagos
       (
         reserva_id,
         cliente_id,
         metodo_pago_id,
         billetera_id,
         monto,
         estado
       )
       VALUES (?, ?, ?, ?, ?, 'PAGADO')`,
      [
        id,
        clienteId,
        metodoBD.id,
        billeteraId,
        totalReal,
      ]
    );

    // =====================================================
    // CONFIRMAR TRANSACCIÓN
    // =====================================================

    await conn.commit();

    return res.json({
      ok: true,
      reservaId: Number(id),
      estado: "PAGADO",
      monto: totalReal,
    });

  } catch (err) {
    if (conn) {
      try {
        await conn.rollback();
      } catch {}
    }

    console.error(
      "Error procesando pago:",
      err
    );

    return res.status(500).json({
      error: "Error procesando el pago",
    });

  } finally {
    if (conn) {
      conn.release();
    }
  }
});

// 📌 OBTENER DATOS Y PRECIO REAL DE UNA FUNCIÓN
router.get("/funcion/:funcionId", async (req, res) => {
    try {
        const { funcionId } = req.params;

        const [[funcion]] = await pool.execute(
            `
            SELECT
                f.id,
                f.fecha,
                f.hora,
                f.tipo_cine,
                f.sala,
                f.precio
            FROM funciones f
            WHERE f.id = ?
            `,
            [funcionId]
        );

        if (!funcion) {
            return res.status(404).json({
                error: "Función no encontrada."
            });
        }

        res.json(funcion);

    } catch (err) {
        console.error("Error obteniendo función:", err);

        res.status(500).json({
            error: "Error obteniendo la función."
        });
    }
});

// 📌 ASIENTOS OCUPADOS DE UNA FUNCIÓN
router.get("/ocupados/funcion/:funcionId", async (req, res) => {
    try {
        const { funcionId } = req.params;

        const [rows] = await pool.execute(
            `
            SELECT asientos
            FROM reservas
            WHERE funcion_id = ?
              AND estado IN ('RESERVADO', 'PAGADO')
              AND asientos IS NOT NULL
              AND asientos <> ''
            `,
            [funcionId]
        );

        const ocupados = [];

        rows.forEach(row => {
            if (!row.asientos) return;

            row.asientos
                .split(",")
                .map(a => a.trim())
                .filter(Boolean)
                .forEach(asiento => {
                    ocupados.push(asiento);
                });
        });

        res.json({
            funcion_id: Number(funcionId),
            ocupados
        });

    } catch (err) {
        console.error("Error obteniendo asientos ocupados:", err);

        res.status(500).json({
            error: "Error obteniendo asientos ocupados."
        });
    }
});

/**
 * ✅ GET /api/reservas/ocupados/:cine/:pelicula/:sala/:horario
 * DEVUELVE ASIENTOS RESERVADOS Y PAGADOS
 */
router.get("/ocupados/:cine/:pelicula/:sala/:horario", async (req, res) => {
  try {
    const { cine, pelicula, sala, horario } = req.params;

    const [rows] = await pool.execute(
      `SELECT asientos
       FROM reservas
       WHERE cine = ?
         AND UPPER(pelicula_titulo) = UPPER(?)
         AND sala = ?
         AND horario = ?
         AND estado='PAGADO'`,
      [cine, pelicula, sala, horario]
    );

    const ocupados = rows
      .map(r => r.asientos)
      .filter(Boolean)
      .flatMap(a => a.split(",").map(x => x.trim()));

    res.json({ ocupados });
  } catch (err) {
    console.error("Error cargando asientos ocupados:", err);
    res.status(500).json({ error: "Error cargando asientos ocupados" });
  }
});


/* ======================================================
   PRODUCTOS + VOUCHER (SIN CAMBIOS)
   ====================================================== */

router.post("/:id/productos", async (req, res) => {
  const { id } = req.params;
  const { productos } = req.body;

  if (!Array.isArray(productos) || productos.length === 0) {
    return res.json({ ok: true });
  }

  try {
    await pool.execute(
      "DELETE FROM productos_reserva WHERE reserva_id = ?",
      [id]
    );

    for (const p of productos) {
      const subtotal = p.precio_unitario * p.cantidad;

      await pool.execute(
        `INSERT INTO productos_reserva
         (reserva_id, producto_id, cantidad, subtotal)
         VALUES (?, ?, ?, ?)`,
        [id, p.producto_id, p.cantidad, subtotal]
      );
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("Error guardando productos:", err);
    res.status(500).json({ error: "Error guardando productos" });
  }
});

router.get("/:id/productos", async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await pool.execute(
      `SELECT p.nombre, pr.cantidad, pr.subtotal
       FROM productos_reserva pr
       JOIN productos p ON pr.producto_id = p.id
       WHERE pr.reserva_id = ?`,
      [id]
    );

    res.json(rows);
  } catch (err) {
    console.error("Error obteniendo productos:", err);
    res.status(500).json({ error: "Error obteniendo productos" });
  }
});

router.post("/:id/enviar-voucher", async (req, res) => {
  const { id } = req.params;

  try {
    const [[r]] = await pool.execute(
      "SELECT * FROM reservas WHERE id = ?",
      [id]
    );

    if (!r) {
      return res.status(404).json({ error: "Reserva no encontrada" });
    }

    const [productos] = await pool.execute(
      `SELECT p.nombre, pr.cantidad, pr.subtotal
       FROM productos_reserva pr
       JOIN productos p ON pr.producto_id = p.id
       WHERE pr.reserva_id = ?`,
      [id]
    );

    let htmlProductos = "";
    let totalProductos = 0;

    if (productos.length === 0) {
      htmlProductos = "<p>No se compraron productos.</p>";
    } else {
      productos.forEach(p => {
        totalProductos += Number(p.subtotal);
        htmlProductos += `
          <p>• ${p.nombre} x${p.cantidad} — S/ ${Number(p.subtotal).toFixed(2)}</p>
        `;
      });
    }


    const respuestaBrevo = await fetch(
      "https://api.brevo.com/v3/smtp/email",
      {
        method: "POST",
        headers: {
          "accept": "application/json",
          "api-key": process.env.BREVO_API_KEY,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          sender: {
            name: "CINERAMA",
            email: "micanalxiexie@gmail.com"
          },
          to: [
            {
              email: r.correo_cliente,
              name: r.nombre_cliente || "Cliente CINERAMA"
            }
          ],
          subject: "🎟️ Confirmación de compra - CINERAMA",
          htmlContent: `
    <!DOCTYPE html>
    <html lang="es">
    <head>
    <meta charset="UTF-8">
    </head>

    <body style="
    margin:0;
    padding:40px;
    background:#f3f3f3;
    font-family:Arial, Helvetica, sans-serif;">

    <div style="
    max-width:650px;
    margin:auto;
    background:white;
    border-radius:15px;
    overflow:hidden;
    box-shadow:0 10px 25px rgba(0,0,0,.15);">

    <!-- ENCABEZADO -->

    <div style="
    background:#151515;
    padding:25px;
    text-align:center;">

    <h1 style="
    margin:0;
    font-size:34px;
    color:#d9d93b;
    letter-spacing:2px;">

    🎬 CINERAMA

    </h1>

    <p style="
    color:white;
    margin-top:8px;">

    Tu compra fue realizada con éxito

    </p>

    </div>

    <!-- CUERPO -->

    <div style="padding:35px;">

    <h2 style="
    text-align:center;
    margin-top:0;
    color:#0f172a;">

    🎟️ Voucher de Compra

    </h2>

    <div style="
    background:#f7f7f7;
    padding:18px;
    border-radius:10px;
    border-left:6px solid #2ecc71;
    margin-bottom:20px;">

    <h3 style="
    margin:0;
    color:#2ecc71;">

    ✅ Estado: PAGADO

    </h3>

    </div>

    <table width="100%" cellspacing="8">

    <tr>
    <td><b>📍 Cine</b></td>
    <td>${r.cine}</td>
    </tr>

    <tr>
    <td><b>🎬 Película</b></td>
    <td>${r.pelicula_titulo}</td>
    </tr>

    <tr>
    <td><b>🎞️ Tipo</b></td>
    <td>${r.tipo_cine}</td>
    </tr>

    <tr>
    <td><b>🕒 Horario</b></td>
    <td>${r.horario}</td>
    </tr>

    <tr>
    <td><b>🪑 Asientos</b></td>
    <td>${r.asientos}</td>
    </tr>

    <tr>
    <td><b>🎟️ Entradas</b></td>
    <td>${r.cantidad_entradas}</td>
    </tr>

    </table>

    <hr style="margin:30px 0;">

    <h3 style="color:#d35400;">
    🍿 Productos Comprados
    </h3>

    ${
    productos.length===0
    ?`
    <p>No se compraron productos.</p>
    `
    :
    productos.map(p=>`
    <div style="
    display:flex;
    justify-content:space-between;
    padding:10px;
    background:#fafafa;
    margin-bottom:8px;
    border-radius:8px;">

    <span>

    ${p.nombre}

    x${p.cantidad}

    </span>

    <span>

    S/ ${Number(p.subtotal).toFixed(2)}

    </span>

    </div>
    `).join("")
    }

    <div style="
    margin-top:15px;
    padding:15px;
    background:#fff8e1;
    border-radius:8px;">

    <p style="margin:4px;">
    <b>Total productos:</b>
    S/ ${totalProductos.toFixed(2)}
    </p>

    <p style="margin:4px;">
    <b>Total entradas:</b>
    S/ ${Number(r.monto_entradas).toFixed(2)}
    </p>

    <h2 style="
    margin-top:18px;
    color:#0b8457;">

    💳 TOTAL PAGADO

    <br>

    S/ ${(Number(r.monto_entradas)+totalProductos).toFixed(2)}

    </h2>

    </div>

    <hr style="margin:30px 0;">

    <h3>👤 Datos del Cliente</h3>

    <table width="100%" cellspacing="8">

    <tr>
    <td><b>Nombre</b></td>
    <td>${r.nombre_cliente}</td>
    </tr>

    <tr>
    <td><b>Correo</b></td>
    <td>${r.correo_cliente}</td>
    </tr>

    <tr>
    <td><b>Método</b></td>
    <td>${r.metodo_pago==="billetera"
    ?`Billetera (${r.billetera})`
    :r.metodo_pago}</td>
    </tr>

    </table>

    <div style="
    margin-top:35px;
    padding:20px;
    background:#e8f5e9;
    border-radius:10px;
    text-align:center;">

    <h2 style="
    margin:0;
    color:#2e7d32;">

    💚 Gracias por elegir CINERAMA

    </h2>

    <p style="margin-top:10px;">

    Esperamos verte nuevamente.

    Disfruta tu película.

    🍿🎬

    </p>

    </div>

    </div>

    <div style="
    background:#151515;
    padding:15px;
    text-align:center;
    color:#ccc;
    font-size:13px;">

    © 2026 CINERAMA

    <br>

    </div>

    </div>

    </body>
</html>
`
        })
    }
  );

const resultadoBrevo = await respuestaBrevo.json();

if (!respuestaBrevo.ok) {
  console.error("❌ ERROR BREVO:", resultadoBrevo);

  return res.status(500).json({
    error: "Error enviando voucher",
    detalle: resultadoBrevo
  });
}

console.log(
  "✅ VOUCHER ENVIADO POR BREVO:",
  resultadoBrevo
);

return res.json({
  ok: true,
  message: "Voucher enviado correctamente",
  messageId: resultadoBrevo.messageId
});

  } catch (err) {
    console.error("❌ ERROR ENVIANDO VOUCHER:");
    console.error(err);

    res.status(500).json({
      error: "Error enviando correo",
      detalle: err.message,
      code: err.code || null,
      response: err.response || null
    });
  }
});

router.get("/funciones/:cineId/:peliculaId", async (req, res) => {
  try {
    const { cineId, peliculaId } = req.params;

    const [rows] = await pool.execute(
      `
      SELECT
        id,
        cine_id,
        pelicula_id,
        tipo_cine,
        sala,
        DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha,
        TIME_FORMAT(hora, '%h:%i %p') AS horario,
        precio
      FROM funciones
      WHERE cine_id = ?
        AND pelicula_id = ?
      ORDER BY fecha ASC, hora ASC
      `,
      [cineId, peliculaId]
    );

    res.json(rows);
  } catch (err) {
    console.error("Error obteniendo funciones:", err);

    res.status(500).json({
      error: "Error obteniendo funciones",
    });
  }
});

router.post("/confirmar-pago", async (req, res) => {
    const {
        funcion_id,
        asientos,
        cantidad_entradas,
        nombre_cliente,
        correo_cliente,
        metodo_pago,
        billetera,
        tipo_documento,
        numero_documento,
        telefono,
        productos
    } = req.body;

    if (!funcion_id) {
        return res.status(400).json({
            error: "La función seleccionada es obligatoria."
        });
    }

    if (!Array.isArray(asientos) || asientos.length === 0) {
        return res.status(400).json({
            error: "Debe seleccionar al menos un asiento."
        });
    }

    if (!nombre_cliente || !correo_cliente) {
        return res.status(400).json({
            error: "Nombre y correo son obligatorios."
        });
    }

    if (!["tarjeta", "billetera"].includes(metodo_pago)) {
        return res.status(400).json({
            error: "Método de pago inválido."
        });
    }

    if (
        metodo_pago === "billetera" &&
        !["Yape", "Plin"].includes(billetera)
    ) {
        return res.status(400).json({
            error: "Debe seleccionar Yape o Plin."
        });
    }

    const cantidadReal = asientos.length;

    if (
        cantidad_entradas !== undefined &&
        Number(cantidad_entradas) !== cantidadReal
    ) {
        return res.status(400).json({
            error: "La cantidad de entradas no coincide con los asientos."
        });
    }

    let conn;

    try {
        conn = await pool.getConnection();

        await conn.beginTransaction();

        // =====================================================
        // 1. OBTENER LA FUNCIÓN REAL
        // =====================================================

        const [[funcion]] = await conn.execute(
            `SELECT
                f.id,
                f.cine_id,
                f.pelicula_id,
                f.tipo_cine,
                f.sala,
                f.fecha,
                f.hora,
                f.precio,
                c.nombre AS cine,
                p.codigo AS pelicula_codigo,
                p.titulo AS pelicula_titulo
             FROM funciones f
             INNER JOIN cines c
                ON c.id = f.cine_id
             INNER JOIN peliculas p
                ON p.id = f.pelicula_id
             WHERE f.id = ?
             LIMIT 1`,
            [funcion_id]
        );

        if (!funcion) {
            await conn.rollback();

            return res.status(404).json({
                error: "La función seleccionada no existe."
            });
        }

        // =====================================================
        // 2. COMPROBAR ASIENTOS OCUPADOS
        // =====================================================

        const [reservasExistentes] = await conn.execute(
            `SELECT asientos
             FROM reservas
             WHERE funcion_id = ?
               AND estado = 'PAGADO'
               AND asientos IS NOT NULL
               AND asientos <> ''`,
            [funcion_id]
        );

        const ocupados = reservasExistentes
            .flatMap(r =>
                String(r.asientos)
                    .split(",")
                    .map(a => a.trim())
                    .filter(Boolean)
            );

        const solicitados = asientos
            .map(a => String(a).trim())
            .filter(Boolean);

        const conflicto = solicitados.filter(
            asiento => ocupados.includes(asiento)
        );

        if (conflicto.length > 0) {
            await conn.rollback();

            return res.status(409).json({
                error: "Uno o más asientos ya fueron ocupados.",
                ocupados: conflicto
            });
        }

        // =====================================================
        // 3. CALCULAR TOTAL DE ENTRADAS
        // =====================================================

        const montoEntradas =
            Number(funcion.precio) * cantidadReal;

        // =====================================================
        // 4. CREAR LA RESERVA YA PAGADA
        // =====================================================

        const [resultadoReserva] = await conn.execute(
            `INSERT INTO reservas
            (
                cine,
                funcion_id,
                pelicula_codigo,
                pelicula_titulo,
                tipo_cine,
                sala,
                horario,
                asientos,
                cantidad_entradas,
                monto_entradas,
                nombre_cliente,
                correo_cliente,
                metodo_pago,
                billetera,
                estado
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PAGADO')`,
            [
                funcion.cine,
                funcion.id,
                funcion.pelicula_codigo,
                funcion.pelicula_titulo,
                funcion.tipo_cine,
                funcion.sala,
                funcion.hora,
                solicitados.join(", "),
                cantidadReal,
                montoEntradas,
                nombre_cliente.trim(),
                correo_cliente.trim(),
                metodo_pago,
                metodo_pago === "billetera"
                    ? billetera
                    : null
            ]
        );

        const reservaId = resultadoReserva.insertId;

        // =====================================================
        // 5. GUARDAR PRODUCTOS
        // =====================================================

        if (Array.isArray(productos) && productos.length > 0) {
            for (const producto of productos) {
                const productoId = Number(producto.producto_id);
                const cantidad = Number(producto.cantidad);

                if (
                    !Number.isInteger(productoId) ||
                    productoId <= 0 ||
                    !Number.isInteger(cantidad) ||
                    cantidad <= 0
                ) {
                    throw new Error("Producto o cantidad inválida.");
                }

                const [[productoBD]] = await conn.execute(
                    `SELECT id, precio
                     FROM productos
                     WHERE id = ?
                       AND activo = 1
                     LIMIT 1`,
                    [productoId]
                );

                if (!productoBD) {
                    throw new Error(
                        `Producto ${productoId} no encontrado.`
                    );
                }

                const subtotal =
                    Number(productoBD.precio) * cantidad;

                await conn.execute(
                    `INSERT INTO productos_reserva
                    (
                        reserva_id,
                        producto_id,
                        cantidad,
                        subtotal
                    )
                    VALUES (?, ?, ?, ?)`,
                    [
                        reservaId,
                        productoId,
                        cantidad,
                        subtotal
                    ]
                );
            }
        }

        // =====================================================
        // 6. BUSCAR / CREAR CLIENTE
        // =====================================================

        let clienteId = null;

        const [[clienteExistente]] = await conn.execute(
            `SELECT id
             FROM clientes
             WHERE correo = ?
             LIMIT 1`,
            [correo_cliente.trim()]
        );

        if (clienteExistente) {
            clienteId = clienteExistente.id;

            await conn.execute(
                `UPDATE clientes
                 SET nombre = ?,
                     tipo_documento = ?,
                     numero_documento = ?,
                     telefono = ?
                 WHERE id = ?`,
                [
                    nombre_cliente.trim(),
                    tipo_documento || null,
                    numero_documento || null,
                    telefono || null,
                    clienteId
                ]
            );
        } else {
            const [resultadoCliente] = await conn.execute(
                `INSERT INTO clientes
                (
                    nombre,
                    correo,
                    tipo_documento,
                    numero_documento,
                    telefono
                )
                VALUES (?, ?, ?, ?, ?)`,
                [
                    nombre_cliente.trim(),
                    correo_cliente.trim(),
                    tipo_documento || null,
                    numero_documento || null,
                    telefono || null
                ]
            );

            clienteId = resultadoCliente.insertId;
        }

        // =====================================================
        // 7. OBTENER MÉTODO DE PAGO
        // =====================================================

        const [[metodoBD]] = await conn.execute(
            `SELECT id
             FROM metodos_pago
             WHERE nombre = ?
             LIMIT 1`,
            [metodo_pago]
        );

        if (!metodoBD) {
            throw new Error(
                "Método de pago no encontrado en MySQL."
            );
        }

        // =====================================================
        // 8. OBTENER BILLETERA
        // =====================================================

        let billeteraId = null;

        if (metodo_pago === "billetera") {
            const [[billeteraBD]] = await conn.execute(
                `SELECT id
                 FROM billeteras
                 WHERE nombre = ?
                 LIMIT 1`,
                [billetera]
            );

            if (!billeteraBD) {
                throw new Error(
                    "Billetera no encontrada en MySQL."
                );
            }

            billeteraId = billeteraBD.id;
        }

        // =====================================================
        // 9. CALCULAR TOTAL REAL
        // =====================================================

        const [[totalProductosBD]] = await conn.execute(
            `SELECT
                COALESCE(SUM(subtotal), 0) AS total_productos
             FROM productos_reserva
             WHERE reserva_id = ?`,
            [reservaId]
        );

        const totalReal =
            montoEntradas +
            Number(totalProductosBD.total_productos || 0);

        // =====================================================
        // 10. REGISTRAR PAGO
        // =====================================================

        await conn.execute(
            `INSERT INTO pagos
            (
                reserva_id,
                cliente_id,
                metodo_pago_id,
                billetera_id,
                monto,
                estado
            )
            VALUES (?, ?, ?, ?, ?, 'PAGADO')`,
            [
                reservaId,
                clienteId,
                metodoBD.id,
                billeteraId,
                totalReal
            ]
        );

        // =====================================================
        // 11. CONFIRMAR TODO
        // =====================================================

        await conn.commit();

        return res.json({
            ok: true,
            reservaId: Number(reservaId),
            estado: "PAGADO",
            monto: totalReal
        });

    } catch (err) {
        if (conn) {
            try {
                await conn.rollback();
            } catch {}
        }

        console.error(
            "❌ Error confirmando pago:",
            err
        );

        return res.status(500).json({
            error: "No se pudo completar la compra.",
            detalle: err.message
        });

    } finally {
        if (conn) {
            conn.release();
        }
    }
});

export default router;
