// ==================== INICIALIZACIÓN ====================
const estadoFiltros = {
  categoria: null,
  zona: null
};

// ==================== EVENT LISTENERS ====================
document.addEventListener("DOMContentLoaded", function() {
  // Cargar inventario al inicio
  mostrarEquipos();

  // Listener para campos complejos
  const esComplejoCheckbox = document.getElementById("es-complejo");
  if (esComplejoCheckbox) {
    esComplejoCheckbox.addEventListener("change", function() {
      document.getElementById("campos-complejos").style.display = this.checked ? "block" : "none";
    });
  }

  // Listener para cambios en categoría
  const categoriaEl = document.getElementById("categoria");
  const hostnameEl = document.getElementById("hostname");
  const camposComplejos = document.getElementById("campos-complejos");

  const categoriasHostname = ["laptop", "cpu", "all in one"];
  const categoriasComplejas = ["laptop", "cpu", "celular", "tableta", "all in one"];

  function actualizarSegunCategoria() {
    const val = (categoriaEl && categoriaEl.value || "").trim().toLowerCase();
    const necesitaHostname = categoriasHostname.includes(val);
    const esComplejo = categoriasComplejas.includes(val);

    if (hostnameEl) hostnameEl.style.display = necesitaHostname ? "block" : "none";
    if (esComplejoCheckbox) esComplejoCheckbox.checked = esComplejo;
    if (camposComplejos) camposComplejos.style.display = esComplejo ? "block" : "none";
  }

  if (categoriaEl) {
    categoriaEl.addEventListener("change", actualizarSegunCategoria);
    actualizarSegunCategoria();
  }

  // Listener para el botón de agregar usuario
  const btnAgregarUsuario = document.getElementById("btn-agregar-usuario");
  if (btnAgregarUsuario) {
    btnAgregarUsuario.addEventListener("click", mostrarModalUsuario);
  }

  // Listener para botón editar
  document.addEventListener("click", async function(e) {
    if (e.target.classList.contains("btn-editar")) {
      const id = e.target.getAttribute("data-id");
      const res = await fetch(`/api/equipos/${id}`);
      const eq = await res.json();

      openAddModal();
      document.querySelector("#add-equipo-modal h2").textContent = "Editar Equipo";
      document.getElementById("btn-equipo-submit").textContent = "Guardar cambios";

      // 🆕 Cargar usuarios y luego seleccionar el correcto
      await cargarUsuarios();

      // Llenar el formulario con los datos
      document.getElementById("placa").value = eq.placa || "";
      document.getElementById("serial").value = eq.serial || "";
      document.getElementById("usuario").value = eq.usuario || "";
      document.getElementById("ubicacion").value = eq.ubicacion || "";
      document.getElementById("categoria").value = eq.categoria || "";

      // Si no existe una opción exacta, buscar por comparación insensible a mayúsculas/acentos
      if (document.getElementById("categoria").value === "" && eq.categoria) {
        const opciones = document.getElementById("categoria").options;
        for (let i = 0; i < opciones.length; i++) {
          if (opciones[i].value.trim().toLowerCase() === eq.categoria.trim().toLowerCase()) {
            document.getElementById("categoria").selectedIndex = i;
            break;
          }
        }
      }

      // Disparar change en categoría para que los listeners muestren hostname y campos complejos si corresponde
      const categoriaEl = document.getElementById("categoria");
      if (categoriaEl) categoriaEl.dispatchEvent(new Event("change"));

      // Mostrar/ocultar y asignar hostname según la categoría y los datos del equipo
      const categoriasHostname = ["laptop", "cpu", "all in one"];
      const mostrarHostname = eq.categoria && categoriasHostname.includes(eq.categoria.trim().toLowerCase());
      const hostnameEl = document.getElementById("hostname");
      if (hostnameEl) {
        hostnameEl.style.display = mostrarHostname ? "block" : "none";
        hostnameEl.value = mostrarHostname ? (eq.hostname || "") : "";
      }
      document.getElementById("descripcion").value = eq.descripcion || "";
      document.getElementById("zona").value = eq.zona || "";
      document.getElementById("estado").value = eq.estado || "";
      document.getElementById("marca-modelo").value = eq.marca || "";
      document.getElementById("fecha-adquisicion").value = eq.fecha_adquisicion ? eq.fecha_adquisicion.split("T")[0] : "";
      document.getElementById("fecha-activacion").value = eq.fecha_activacion ? eq.fecha_activacion.split("T")[0] : "";
      
      // Campos complejos
      const categoriasComplejas = ["laptop", "cpu", "celular", "tableta", "all in one"];
      const esComplejo = eq.categoria && categoriasComplejas.includes(eq.categoria.trim().toLowerCase());
      document.getElementById("es-complejo").checked = esComplejo;
      document.getElementById("campos-complejos").style.display = esComplejo ? "block" : "none";
      document.querySelector("[name='procesador']").value = eq.procesador || "";
      document.querySelector("[name='ram']").value = eq.ram || "";
      document.querySelector("[name='almacenamiento']").value = eq.almacenamiento || "";

      // Guardar el id en el formulario (oculto)
      document.getElementById("form-equipo").setAttribute("data-edit-id", id);
    }
  });

  // Listener para submit del formulario de equipos
  document.getElementById("form-equipo").addEventListener("submit", async (e) => {
    e.preventDefault();

  const editId = e.target.getAttribute("data-edit-id");
  const placaIngresada = document.getElementById("placa").value.trim().toLowerCase();

  // Solo validar placa si NO es edición
  if (!editId) {
    
    // 1. Obtener todas las placas existentes
    const resInventario = await fetch("/api/inventario");
    const dataInventario = await resInventario.json();
    const placas = [];

    if (Array.isArray(dataInventario.equipos_complejos)) {
      placas.push(...dataInventario.equipos_complejos.map(eq => (eq.placa || '').trim().toLowerCase()));
    }
    if (Array.isArray(dataInventario.equipos_perifericos)) {
      placas.push(...dataInventario.equipos_perifericos.map(eq => (eq.placa || '').trim().toLowerCase()));
    }

    // 2. Validar si la placa ya existe
    if (placas.includes(placaIngresada)) {
      alert("Ya existe un equipo con esa placa.");
      return;
    }
  }

  // ...resto del código sin cambios...
  const categoria = document.getElementById("categoria").value;
  const esComplejo = document.getElementById("es-complejo").checked;
  const categoriasValidas = ["Celular", "CPU", "Laptop", "Tableta", "All in one"];

  if (esComplejo && !categoriasValidas.includes(categoria)) {
    alert("Los datos espeficos no aplican a la categoria seleccionada");
    return;
  }

  const formData = new FormData(e.target);
  let res, data;
  if (editId) {
    // Edición: PUT
    res = await fetch(`/api/equipos/${editId}`, {
      method: "PUT",
      body: formData
    });
    data = await res.json();
    e.target.removeAttribute("data-edit-id");
  } else {
    // Alta: POST
    res = await fetch("/api/equipos", {
      method: "POST",
      body: formData
    });
    data = await res.json();
  }

  closeAddEquipoModal();
  mostrarEquipos();
});
}); // Fin de DOMContentLoaded

// ==================== FUNCIONES ====================

// 📌 Cargar usuarios en el select
async function cargarUsuarios() {
  try {
    const res = await fetch("/api/usuarios");
    const data = await res.json();
    
    if (data.success) {
      const selectUsuario = document.getElementById("usuario");
      // Limpiar opciones existentes excepto la primera
      selectUsuario.innerHTML = '<option value="" disabled selected>Seleccionar Usuario</option>';
      
      // Agregar usuarios desde la BD
      data.usuarios.forEach(usuario => {
        const option = document.createElement("option");
        option.value = usuario.nombre;
        option.textContent = usuario.nombre;
        option.setAttribute("data-id", usuario.id_usuario);
        selectUsuario.appendChild(option);
      });
    }
  } catch (err) {
    console.error("Error al cargar usuarios:", err);
  }
}

// Función para mostrar el modal de agregar equipo
function openAddModal() {
  const modal = document.getElementById("add-equipo-modal");
  const title = modal.querySelector("h2");
  const submitBtn = document.getElementById("btn-equipo-submit");
  const form = document.getElementById("form-equipo");

  // Resetear a modo "Agregar"
  title.textContent = "Agregar Nuevo Equipo";
  submitBtn.textContent = "Agregar";
  form.removeAttribute("data-edit-id");
  form.reset();

  // Ocultar campos que aplican solo en edición o cuando no corresponda
  document.getElementById("campos-complejos").style.display = "none";
  const hostnameEl = document.getElementById("hostname");
  if (hostnameEl) hostnameEl.style.display = "none";

  // 🆕 Cargar usuarios
  cargarUsuarios();

  // Mostrar modal
  modal.classList.remove("hidden");
}

function closeAddEquipoModal() {
  const modal = document.getElementById("add-equipo-modal");
  const form = document.getElementById("form-equipo");

  modal.classList.add("hidden");

  // Limpiar y resetear estado del formulario a modo "Agregar"
  form.reset();
  form.removeAttribute("data-edit-id");
  document.getElementById("campos-complejos").style.display = "none";
  document.querySelector("#add-equipo-modal h2").textContent = "Agregar Nuevo Equipo";
  const submitBtn = document.getElementById("btn-equipo-submit");
  if (submitBtn) submitBtn.textContent = "Agregar";
  const hostnameEl = document.getElementById("hostname");
  if (hostnameEl) hostnameEl.style.display = "none";
}

function obtenerImagen(eq) {
  // Si el registro tiene imagen, la mostramos
  if (eq.imagen) {
    return `<img src="/${eq.imagen}" width="150" alt="Imagen de ${eq.descripcion}">`;
  }

  // Si no tiene, le asignamos una genérica según categoría
  return `<img src="/imagen/generica/${eq.categoria.toLowerCase()}.jpg" width="150" alt="Genérica">`;
}
  // 📌 Cargar inventario desde la API
function mostrarEquipos() {
  fetch("/api/inventario")
    .then(res => res.json())
    .then(data => {
      renderEquipos(data, estadoFiltros.categoria, estadoFiltros.zona);

      
      // Filtros por zona
      const filtroZonaDiv = document.getElementById("filtro-zona");
      filtroZonaDiv.innerHTML = "";

      const zonas = ["Bogota", "Pasto", "Buga"];

      zonas.forEach(zona => {
        const btn = document.createElement("button");
        btn.textContent = zona;
        btn.onclick = () => {
          estadoFiltros.zona = zona;
          estadoFiltros.categoria = null; // ← Reinicia el filtro de categoría
          renderEquipos(data, estadoFiltros.categoria, estadoFiltros.zona);
          renderConteoPorCategoria(data);
        };
        filtroZonaDiv.appendChild(btn);
      });

      // Botón para limpiar filtro de zona
      const btnTodosZonas = document.createElement("button");
      btnTodosZonas.textContent = "Todas las zonas";
      btnTodosZonas.onclick = () => {
        estadoFiltros.zona = null;
        renderEquipos(data, estadoFiltros.categoria, estadoFiltros.zona);
        renderConteoPorCategoria(data); // ← Actualiza conteo al limpiar zona
      };
      filtroZonaDiv.appendChild(btnTodosZonas);

      // Mostrar filtros y conteo por categoría
      renderConteoPorCategoria(data); // ← Nueva función para conteo dinámico
    });
}

// Nueva función para mostrar conteo por categoría según zona y estado activo
function renderConteoPorCategoria(data) {
  const filtroDiv = document.getElementById("filtro-complejos");
  filtroDiv.innerHTML = "";

  // Filtrar solo equipos activos y por zona si está seleccionada
  const activos = [
    ...(data.equipos_complejos || []),
    ...(data.equipos_perifericos || [])
  ].filter(eq => 
    eq.estado && eq.estado.trim().toLowerCase() === "activo" &&
    (!estadoFiltros.zona || (eq.zona && eq.zona.trim().toLowerCase() === estadoFiltros.zona.trim().toLowerCase()))
  );

  // Contar activos por categoría
  const conteoPorCategoria = {};
  activos.forEach(eq => {
    if (!conteoPorCategoria[eq.categoria]) conteoPorCategoria[eq.categoria] = 0;
    conteoPorCategoria[eq.categoria]++;
  });

  Object.entries(conteoPorCategoria).forEach(([categoria, cantidad]) => {
    const btn = document.createElement("button");
    btn.textContent = `${categoria} (${cantidad})`;
    btn.onclick = () => {
      estadoFiltros.categoria = categoria;
      renderEquipos(data, estadoFiltros.categoria, estadoFiltros.zona);
      renderConteoPorCategoria(data); // ← Actualiza conteo al cambiar categoría
    };
    filtroDiv.appendChild(btn);
  });
}


function renderEquipos(data, categoriaFiltrada = null, zonaFiltrada = null) {
    document.getElementById("items-complejos").innerHTML = "";
    document.getElementById("items-perifericos").innerHTML = "";
    const todos = [];
    if (Array.isArray(data.equipos_complejos)) todos.push(...data.equipos_complejos);
    if (Array.isArray(data.equipos_perifericos)) todos.push(...data.equipos_perifericos);

    const categoriasHostname = ["laptop", "cpu", "all in one"];
    const categoriasComplejas = ["laptop", "cpu", "celular", "tableta","all in one"];
    
    function normalizarZona(zona) {
    return zona ? zona.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") : "";
  } 
    todos.forEach(eq => {
     // No mostrar si el estado es "Baja"
  if (eq.estado && eq.estado.trim().toLowerCase() === "baja") return;

  // Filtrar por categoría
  if (categoriaFiltrada && eq.categoria !== categoriaFiltrada) return;

  // Filtrar por zona
  if (
    zonaFiltrada &&
    normalizarZona(eq.zona) !== normalizarZona(zonaFiltrada)
  ) return;

    const esComplejo = eq.categoria && categoriasComplejas.includes(eq.categoria.trim().toLowerCase());

    // Define la clase según el estado
    const estadoClase = eq.estado && eq.estado.trim().toLowerCase() === "activo"
      ? "estado-activo"
      : "estado-inactivo";

     let hostnameHtml = "";
    if (
      eq.categoria &&
      categoriasHostname.includes(eq.categoria.trim().toLowerCase())
    ) {
      hostnameHtml = `<p><b>Hostname:</b> ${eq.hostname || "N/A"}</p>`;
    } 

    const card = document.createElement("div");
    card.className = "item-card";
    card.innerHTML = `
      <h3>${eq.placa} - ${eq.serial}</h3>
      <p><b>Usuario:</b> ${eq.usuario || "N/A"}</p>
      <p><b>Categoría:</b> ${eq.categoria || "N/A"}</p>
      <p><b>Ubicación:</b> ${eq.ubicacion || "N/A"}</p>
      <p><b>Zona:</b> ${eq.zona || "N/A"}</p>

      
       ${
      eq.categoria &&
      ["laptop", "cpu", "all in one"].includes(eq.categoria.trim().toLowerCase())
        ? `<p><b>Hostname:</b> ${eq.hostname || "N/A"}</p>`
        : ""
      } 
      <p><b>Estado:</b> <span class="${estadoClase} estado-badge">${eq.estado || "N/A"}</span></p>
      <div class="btn-center">
        <button class="btn-editar" data-id="${eq.id_equipo}">Editar</button>  
      </div>
    `;
      const img = document.createElement("img");
      img.width = 150;
      img.alt = `Imagen de ${eq.descripcion}`;
      img.src = eq.imagen ? `/${eq.imagen}` : `/imagen/generica/${eq.categoria ? eq.categoria.trim().toLowerCase() : 'generica'}.jpg`;
      card.appendChild(img);
      card.style.cursor = "pointer";

      card.addEventListener("click", function(e) {
        if (e.target.classList.contains("btn-editar")) return;
        window.location.href = `detalle.html?id=${eq.id_equipo}`;
      });
      if (esComplejo) {
        document.getElementById("items-complejos").appendChild(card);
      } else {
        document.getElementById("items-perifericos").appendChild(card);
      }
    });
  }



  
function filtrar(tipo) {
  const input = document.getElementById(`buscador-${tipo}`);
  const filtro = input.value.toLowerCase();
  const contenedor = document.getElementById(`items-${tipo}`);
  const items = contenedor.querySelectorAll('.item-card'); 

  items.forEach(item => {
    const texto = item.textContent.toLowerCase();
    if (texto.includes(filtro)) {
      item.style.display = '';
    } else {
      item.style.display = 'none';
    }
  });
}


  function filtrarPorCategoria(categoria, data) {
  estadoFiltros.categoria = categoria;
  renderEquipos(data, estadoFiltros.categoria, estadoFiltros.zona);
}

// ==================== REGISTRO DE USUARIOS ====================

function mostrarModalUsuario() {
  let modal = document.getElementById("modal-usuario");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-usuario";
    modal.className = "modal-overlay";
    modal.innerHTML = `
      <div class="modal-content">
        <h2>Registrar Usuario</h2>
        <form id="form-usuario">
          <input type="text" id="nuevoUsuario" placeholder="Usuario" required><br>
          <input type="password" id="nuevoPassword" placeholder="Contraseña" required><br>
          <input type="text" id="nuevoArea" placeholder="Área" required><br>
          <select  id="nuevoRol" required>
            <option value="" disabled selected>Seleccione un rol</option>
            <option value="invitado">Invitado</option>
            <option value="administrador">Administrador</option>
          </select>
          <button type="submit" class="btn-primary">Registrar</button>
          <button type="button" id="cerrarModalUsuario" class="btn-secondary">Cancelar</button>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    // Listener para cerrar el modal
    document.getElementById("cerrarModalUsuario").onclick = () => {
      modal.remove();
    };

    // Listener para enviar el formulario
    document.getElementById("form-usuario").onsubmit = async function(e) {
      e.preventDefault();
      const usuario = document.getElementById('nuevoUsuario').value;
      const password = document.getElementById('nuevoPassword').value;
      const area = document.getElementById('nuevoArea').value;
      const role = document.getElementById('nuevoRol').value;

 try {
        const res = await fetch('/api/registro', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario, password, area, role })
        });
        const data = await res.json();
        if (data.success) {
          alert(`¡Usuario ${usuario} creado como ${role}!`);
          modal.remove();
        } else {
          alert(data.message || "No se pudo registrar");
        }
      } catch (err) {
        console.error(err);
        alert('Error en el servidor');
      }
    };
  } else {
    modal.style.display = "flex";
  }
}


