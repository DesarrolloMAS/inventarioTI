const express = require("express");
const { Pool } = require("pg");
const path = require("path");
const multer = require("multer");

const app = express();
const PORT = 3000;

// conexión a PostgreSQL
const pool = new Pool({
  user: "postgres",     
  host: "localhost",    
  database: "inventario", 
  password: "Desarrollo@26*",
  port: 5432
});

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/imagen", express.static(path.join(__dirname, "imagen")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Configuración de multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "imagen")),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// 📌 Registrar equipo
app.post("/api/equipos", upload.single("imagen"), async (req, res) => {
  try {
    const {
      descripcion, placa, serial, estado, usuario, ubicacion,
      categoria, fecha_adquisicion, fecha_activacion, marca, zona,
      hostname, procesador, ram, almacenamiento
    } = req.body;

    // Buscar IDs
    let id_usuario = null;
    if (usuario) {
      const r = await pool.query('SELECT id_usuario FROM usuario WHERE nombre=$1', [usuario]);
      if (r.rows.length) {
        id_usuario = r.rows[0].id_usuario;
      } else {
        // Si no existe, lo crea automáticamente
        const nuevoUsuario = await pool.query(
          "INSERT INTO usuario (nombre) VALUES ($1) RETURNING id_usuario",
          [usuario]
        );
        id_usuario = nuevoUsuario.rows[0].id_usuario;
      }
    }

    let id_ubicacion = null;
    if (ubicacion) {
      const r = await pool.query('SELECT id_ubicacion FROM ubicacion WHERE nombre=$1', [ubicacion]);
      if (r.rows.length) id_ubicacion = r.rows[0].id_ubicacion;
    }

    let id_categoria = null;
    if (categoria) {
      const r = await pool.query('SELECT id_categoria FROM categoria WHERE LOWER(TRIM(categoria))=$1', [categoria.trim().toLowerCase()]);
      if (r.rows.length) {
        id_categoria = r.rows[0].id_categoria;
      } else {
        const ins = await pool.query('INSERT INTO categoria (categoria) VALUES ($1) RETURNING id_categoria', [categoria.trim()]);
        id_categoria = ins.rows[0].id_categoria;
      }
    }

    // Imagen
    const rutaImagen = req.file
      ? `imagen/${req.file.filename}`
      : `imagen/generica/${categoria.toLowerCase()}.jpg`;

    const fechaAdq = fecha_adquisicion || null;
    const fechaAct = fecha_activacion || null;
    const prestamo = req.body.prestamo || false;

    // Insertar equipo
    const insertEq = await pool.query(
      `INSERT INTO equipo (descripcion, placa, serial, estado, id_usuario, id_ubicacion, id_categoria,
       fecha_adquisicion, fecha_activacion, marca, imagen, zona, prestamo)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [descripcion, placa, serial, estado, id_usuario, id_ubicacion, id_categoria, fechaAdq, fechaAct, marca, rutaImagen, zona, prestamo || false]
    );

    const equipo = insertEq.rows[0];

    // hostname
    if (hostname && ["laptop", "cpu", "all in one"].includes(categoria.trim().toLowerCase())) {
      await pool.query(
        "INSERT INTO hostname (id_equipo, id_usuario, hostname) VALUES ($1,$2,$3)",
        [equipo.id_equipo, id_usuario, hostname]
      );
    }

    // equipo complejo
    const complejas = ["laptop", "cpu", "celular", "tableta", "all in one"];
    if (complejas.includes(categoria.trim().toLowerCase())) {
      await pool.query(
        `INSERT INTO equipo_complejo (id_equipo, procesador, ram, almacenamiento)
         VALUES ($1,$2,$3,$4)`,
        [equipo.id_equipo, procesador, ram, almacenamiento]
      );
    }

    res.status(201).json({ success: true, message: "✅ Equipo registrado correctamente", equipo });

  } catch (err) {
    console.error("❌ Error al insertar:", err);
    res.status(500).json({ error: "Error al registrar equipo" });
  }
});








app.get("/api/equipos/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT e.id_equipo, e.descripcion, e.placa, e.serial, e.estado,
             e.fecha_adquisicion, e.fecha_activacion, e.marca, e.imagen, e.zona, e.prestamo,
             u.nombre AS usuario,
             ub.nombre AS ubicacion,
             c.categoria AS categoria,
             ec.procesador, ec.ram, ec.almacenamiento,
             (SELECT hostname FROM hostname h WHERE h.id_equipo = e.id_equipo LIMIT 1) AS hostname
      FROM equipo e
      LEFT JOIN equipo_complejo ec ON e.id_equipo = ec.id_equipo
      LEFT JOIN usuario u ON e.id_usuario = u.id_usuario
      LEFT JOIN ubicacion ub ON e.id_ubicacion = ub.id_ubicacion
      LEFT JOIN categoria c ON e.id_categoria = c.id_categoria
      WHERE e.id_equipo = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Equipo no encontrado" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error al obtener equipo:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});


app.listen(PORT, () => console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`));




app.put("/api/equipos/:id", upload.single("imagen"), async (req, res) => {
  try {
    const id = req.params.id;
    const { descripcion, placa, serial, estado, usuario, ubicacion, categoria, fecha_adquisicion, fecha_activacion, marca, zona, procesador, ram, almacenamiento, hostname} = req.body;
    // Buscar IDs
    let id_usuario = null;
    if (usuario) {
      const resUsuario = await pool.query('SELECT id_usuario FROM usuario WHERE nombre = $1', [usuario]);
      if (resUsuario.rows.length > 0) id_usuario = resUsuario.rows[0].id_usuario;
    }
    let id_ubicacion = null;
    if (ubicacion) {
      const r = await pool.query(
        'SELECT id_ubicacion FROM ubicacion WHERE LOWER(TRIM(nombre)) = $1',
        [ubicacion.trim().toLowerCase()]
      );
      if (r.rows.length) {
        id_ubicacion = r.rows[0].id_ubicacion;
      } else {
        const ins = await pool.query(
          'INSERT INTO ubicacion (nombre) VALUES ($1) RETURNING id_ubicacion',
          [ubicacion.trim()]
        );
        id_ubicacion = ins.rows[0].id_ubicacion;
      }
    }
    let id_categoria = null;
    if (categoria) {
      const resCategoria = await pool.query(
        'SELECT id_categoria FROM categoria WHERE LOWER(TRIM(categoria)) = $1',
        [categoria.trim().toLowerCase()]
      );
      if (resCategoria.rows.length > 0) {
        id_categoria = resCategoria.rows[0].id_categoria;
      } else {
        const insertCat = await pool.query(
          'INSERT INTO categoria (categoria) VALUES ($1) RETURNING id_categoria',
          [categoria.trim()]
        );
        id_categoria = insertCat.rows[0].id_categoria;
      }
    }
    // Imagen
    let rutaImagen;
    if (req.file) {
      rutaImagen = "imagen/" + req.file.filename;
    }
    // Fechas
    const fechaAdq = (!fecha_adquisicion || fecha_adquisicion === "") ? null : fecha_adquisicion;
    const fechaAct = (!fecha_activacion || fecha_activacion === "") ? null : fecha_activacion;
    // Actualizar equipo
    const campos = [
      descripcion, placa, serial, estado, id_usuario, id_ubicacion, id_categoria, fechaAdq, fechaAct, marca, zona, id
    ];
    let query = `
      UPDATE equipo SET
        descripcion=$1, placa=$2, serial=$3, estado=$4, id_usuario=$5, id_ubicacion=$6, id_categoria=$7,
        fecha_adquisicion=$8, fecha_activacion=$9, marca=$10, zona=$11
      WHERE id_equipo=$12 RETURNING *
    `;
    if (rutaImagen) {
      query = `
        UPDATE equipo SET
          descripcion=$1, placa=$2, serial=$3, estado=$4, id_usuario=$5, id_ubicacion=$6, id_categoria=$7,
          fecha_adquisicion=$8, fecha_activacion=$9, marca=$10, zona=$11, imagen='${rutaImagen}'
        WHERE id_equipo=$12 RETURNING *
      `;
    }
    const result = await pool.query(query, campos);

       if (
      hostname &&
      ["laptop", "cpu", "all in one"].includes((categoria || "").trim().toLowerCase())
    ) {
      const resHost = await pool.query("SELECT * FROM hostname WHERE id_equipo=$1", [id]);
      if (resHost.rows.length > 0) {
        await pool.query(
          "UPDATE hostname SET hostname=$1, id_usuario=$2 WHERE id_equipo=$3",
          [hostname, id_usuario, id]
        );
      } else {
        await pool.query(
          "INSERT INTO hostname (id_equipo, id_usuario, hostname) VALUES ($1, $2, $3)",
          [id, id_usuario, hostname]
        );
      }
    }

    // Actualizar equipo_complejo si aplica
    const categoriasComplejas = ["laptop", "cpu", "celular", "tableta", "all in one"];
    if (categoria && categoriasComplejas.includes(categoria.trim().toLowerCase())) {
      // Si ya existe, actualiza; si no, inserta
      const resEC = await pool.query('SELECT * FROM equipo_complejo WHERE id_equipo=$1', [id]);
      if (resEC.rows.length > 0) {
        await pool.query(
          `UPDATE equipo_complejo SET procesador=$1, ram=$2, almacenamiento=$3 WHERE id_equipo=$4`,
          [procesador, ram, almacenamiento, id]
        );
      } else {
        await pool.query(
          `INSERT INTO equipo_complejo (id_equipo, procesador, ram, almacenamiento) VALUES ($1, $2, $3, $4)`,
          [id, procesador, ram, almacenamiento]
        );
      }
    } else {
      // Si ya no es complejo, elimina registro de equipo_complejo
      await pool.query('DELETE FROM equipo_complejo WHERE id_equipo=$1', [id]);
    }
    res.json({ success: true, equipo: result.rows[0] });
  } catch (err) {
    console.error("❌ Error al actualizar:", err);
    res.status(500).json({ error: "Error al actualizar equipo" });
  }
});
app.put("/api/equipos/:id/prestamo", async (req, res) => {
  try {
    const { id } = req.params;
    const { prestamo } = req.body;

    const result = await pool.query(
      'UPDATE equipo SET prestamo = $1 WHERE id_equipo = $2 RETURNING *',
      [prestamo, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Equipo no encontrado" });
    }

    res.json({ 
      success: true, 
      message: prestamo ? "Equipo en préstamo" : "Equipo disponible",
      equipo: result.rows[0] 
    });

  } catch (err) {
    console.error("❌ Error al cambiar estado de préstamo:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});




    
// ========================= API ============================= //

// Ruta API → devuelve inventario desde la BD
app.get("/api/inventario", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.id_equipo, e.descripcion, e.placa, e.serial, e.estado,
             e.fecha_adquisicion, e.fecha_activacion, e.marca, e.imagen, e.zona, e.prestamo,
             u.nombre AS usuario,
             ub.nombre AS ubicacion,
             c.categoria AS categoria,
             ec.procesador, ec.ram, ec.almacenamiento, -- ← la coma aquí
             (SELECT hostname FROM hostname h WHERE h.id_equipo = e.id_equipo LIMIT 1) AS hostname
      FROM equipo e
      LEFT JOIN equipo_complejo ec ON e.id_equipo = ec.id_equipo
      LEFT JOIN usuario u ON e.id_usuario = u.id_usuario
      LEFT JOIN ubicacion ub ON e.id_ubicacion = ub.id_ubicacion
      LEFT JOIN categoria c ON e.id_categoria = c.id_categoria
    `);
    
     const conteo = await pool.query(`
      SELECT c.categoria, COUNT(e.id_equipo) AS cantidad
      FROM categoria c
      LEFT JOIN equipo e ON c.id_categoria = e.id_categoria
      GROUP BY c.categoria
      ORDER BY c.categoria
    `);

    const categoriasComplejas = ["laptop", "cpu", "celular", "tableta", "all in one" ];
    const equipos_complejos = result.rows.filter(eq => 
      eq.categoria && categoriasComplejas.includes(eq.categoria.trim().toLowerCase())
    );
    const equipos_perifericos = result.rows.filter(eq => 
      !eq.categoria || !categoriasComplejas.includes(eq.categoria.trim().toLowerCase())
    );

    res.json({
      equipos_complejos,
      equipos_perifericos,
      conteo_categorias: conteo.rows
    });
  } catch (err) {
    console.error("❌ Error en consulta:", err);
    res.status(500).json({ error: "Error al obtener inventario" });
  }
});




// ========================= REGISTRO DE USUARIOS ============================= //

// Conexión a la base de datos de usuarios
const poolUsuarios = new Pool({
  user: "postgres",
  host: "localhost",
  database: "usuarios", // <-- nombre de la base de datos de usuarios
  password: "Desarrollo@26*",
  port: 5432
});

// REGISTRO DE USUARIOS
app.post("/api/registro", async (req, res) => {
  try {
    const { usuario, password, area, role } = req.body;
    if (!usuario || !password || !area || !role) {
      return res.json({ success: false, message: "Faltan campos obligatorios" });
    }
    // Verifica si el usuario ya existe
    const existe = await poolUsuarios.query("SELECT * FROM usuarios WHERE usuario = $1", [usuario]);
    if (existe.rows.length > 0) {
      return res.json({ success: false, message: "El usuario ya existe" });
    }
    // Inserta usuario
    await poolUsuarios.query(
      "INSERT INTO usuarios (usuario, password, area, role) VALUES ($1, $2, $3, $4)",
      [usuario, password, area, role]
    );
    res.json({ success: true });
  } catch (err) {
    console.error("Error en el registro:", err);
    res.json({ success: false, message: "Error en el servidor" });
  }
});
// endpoint para obtener la lista de usuarios
app.get("/api/usuarios", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id_usuario, nombre 
      FROM usuario 
      ORDER BY nombre ASC
    `);
    res.json({ success: true, usuarios: result.rows });
  } catch (err) {
    console.error("❌ Error al obtener usuarios:", err);
    res.status(500).json({ error: "Error al obtener usuarios" });
  }
});

// LOGIN DE USUARIOS
app.post("/api/login", async (req, res) => {
  try {
    const { usuario, password } = req.body;
    if (!usuario || !password) {
      return res.json({ success: false, message: "Faltan usuario o contraseña" });
    }
    const result = await poolUsuarios.query(
      "SELECT * FROM usuarios WHERE usuario = $1 AND password = $2",
      [usuario, password]
    );
    if (result.rows.length > 0) {
      const role = result.rows[0].role || 'invitado';
      res.json({ success: true, role }); 
    } else {
      res.json({ success: false, message: "Usuario o contraseña incorrectos" });
    }
  } catch (err) {
    console.error("Error en el login:", err);
    res.json({ success: false, message: "Error en el servidor" });
  }
});




