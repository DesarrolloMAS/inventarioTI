const estadoFiltros = {
categoria: null,
zona: null
};
 
  // 📌 Cargar inventario desde la API
 function mostrarEquipos() {
  fetch("/api/inventario")
    .then(res => res.json())
    .then(data => {
        console.log(data.equipos_complejos); // <-- Agrega esto
    console.log(data.equipos_perifericos);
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
          renderEquipos(data, estadoFiltros.categoria, estadoFiltros.zona);
        };
        filtroZonaDiv.appendChild(btn);
      });

      // Botón para limpiar filtro de zona
      const btnTodosZonas = document.createElement("button");
      btnTodosZonas.textContent = "Todas las zonas";
      btnTodosZonas.onclick = () => {
        estadoFiltros.zona = null;
        renderEquipos(data, estadoFiltros.categoria, estadoFiltros.zona);
      };
      filtroZonaDiv.appendChild(btnTodosZonas);


        // Mostrar filtros y conteo por categoría
        const filtroDiv = document.getElementById("filtro-complejos");
        filtroDiv.innerHTML = "";
      

if (Array.isArray(data.conteo_categorias)) {
        // Filtrar solo equipos activos
        const activos = [
          ...(data.equipos_complejos || []),
          ...(data.equipos_perifericos || [])
        ].filter(eq => eq.estado && eq.estado.trim().toLowerCase() === "activo");

        // Contar activos por categoría
        const conteoPorCategoria = {};
        activos.forEach(eq => {
          if (!conteoPorCategoria[eq.categoria]) conteoPorCategoria[eq.categoria] = 0;
          conteoPorCategoria[eq.categoria]++;
        });

        Object.entries(conteoPorCategoria).forEach(([categoria, cantidad]) => {
          const btn = document.createElement("button");
          btn.textContent = `${categoria} (${cantidad})`;
          btn.onclick = () => filtrarPorCategoria(categoria, data);
          filtroDiv.appendChild(btn);
        });
      }
    });
}


function renderEquipos(data, categoriaFiltrada = null, zonaFiltrada = null) {
    document.getElementById("items-complejos").innerHTML = "";
    document.getElementById("items-perifericos").innerHTML = "";
    const todos = [];
    if (Array.isArray(data.equipos_complejos)) todos.push(...data.equipos_complejos);
    if (Array.isArray(data.equipos_perifericos)) todos.push(...data.equipos_perifericos);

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

    const card = document.createElement("div");
    card.className = "item-card" + (eq.prestamo ? " en-prestamo" : "");
    card.innerHTML = `
      <h3>${eq.placa} - ${eq.serial}</h3>
      <p><b>Usuario:</b> ${eq.usuario || "N/A"}</p>
      <p><b>Categoría:</b> ${eq.categoria || "N/A"}</p>
      <p><b>Ubicación:</b> ${eq.ubicacion || "N/A"}</p>
      <p><b>Zona:</b> ${eq.zona || "N/A"}</p>
      <p><b>Estado:</b> <span class="${estadoClase} estado-badge">${eq.estado || "N/A"}</span></p>
      <div class="btn-editar-container">
        <button class="btn-editar" data-id="${eq.id_equipo}">Editar</button>
      </div>
      <div class="btn-prestamo-container">
        <button class="btn-prestamo ${eq.prestamo ? 'en-prestamo' : ''}" onclick="cambiarPrestamo(${eq.id_equipo}, ${!eq.prestamo}, event)">
          ${eq.prestamo ? 
            `<svg width="14" height="14" viewBox="0 0 24 24" fill="white" style="margin-right: 4px;">
               <path d="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z"/>
             </svg>` 
            : 
            `<svg width="14" height="14" viewBox="0 0 512 512"  style="margin-right: 4px;">
               <path d="M506.033,234.379c-3.835-10.318-9.432-20.046-16.362-28.81c-20.996-26.601-53.633-46.272-93.351-59.9c-2.87-0.957-5.821-1.921-8.764-2.799c-15.326-4.792-31.609-8.627-48.632-11.498c-25.198-4.274-52.014-6.483-79.939-6.483h-4.864c-16.506,0.144-32.638,1.108-48.258,2.727c-27.557,2.943-53.568,8.102-77.291,15.47c-13.707,4.13-26.672,9.066-38.682,14.592c-3.828,1.77-7.591,3.612-11.275,5.526c-23.132,12.152-42.509,27.112-56.432,45.013c-13.93,17.908-22.255,39.2-22.183,62.116v0.734c0.079,11.204,2.137,21.96,6.044,31.68c6.85,17.248,19.305,31.242,34.854,42.071c23.428,16.283,54,26.457,89.371,33.012c35.437,6.554,75.816,9.281,118.692,9.281c2.656,0,5.382,0,8.03-0.072c67.052-0.59,128.06-7.224,174.405-24.392c23.204-8.692,42.948-20.111,57.54-35.803c7.217-7.887,13.117-16.873,17.096-26.824c3.98-9.944,6.038-20.772,5.965-32.191v-0.741C511.927,255.742,509.862,244.69,506.033,234.379z M478.842,267.829c0,7.512-1.252,13.995-3.612,19.888c-4.123,10.318-11.786,19.528-23.795,27.853c-17.83,12.527-45.243,22.398-78.838,28.658c-33.595,6.339-73.312,9.361-115.822,9.656c-2.655,0.072-5.231,0.072-7.814,0.072c-63.217,0.072-119.728-6.331-158.41-20.851c-19.377-7.145-34.04-16.211-43.322-26.378c-4.64-5.08-8.03-10.462-10.39-16.283c-2.353-5.821-3.605-12.232-3.684-19.6v-0.511c0-14.958,5.015-28.586,15.182-41.775c12.081-15.693,31.976-30.213,57.692-41.855c9.426,18.348,17.088,35.811,23.133,50.252c11.124,26.306,34.408,17.167,28.515-7.512c-3.317-14.297-7.001-32.789-15.693-55.849c23.579-6.93,50.028-11.722,78.392-14.002c10.023,24.535,17.391,47.963,22.989,66.829c8.771,29.321,35.364,22.471,32.126-4.497c-1.921-16.132-3.612-36.983-10.685-63.807c30.206,0.295,58.871,3.54,84.731,9.066c5.454,21.291,9.282,41.186,12.232,57.764c5.446,30.429,32.342,26.378,32.048-1.18c-0.072-12.009,0.223-26.45-1.252-44.208c9.21,3.461,17.83,7.224,25.716,11.275c19.815,10.167,35.141,22.247,45.236,35.221c10.167,12.965,15.182,26.37,15.326,41.257V267.829z"/>
             </svg>`
          }
        </button>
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
  
  // 📌 Cargar inventario al abrir la página
  document.addEventListener("DOMContentLoaded",  mostrarEquipos);
async function cambiarPrestamo(idEquipo, nuevoEstado, event) {
  event.stopPropagation();
  
  try {
    const response = await fetch(`/api/equipos/${idEquipo}/prestamo`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prestamo: nuevoEstado })
    });

    const result = await response.json();
    
    if (result.success) {
      mostrarEquipos();
      alert(nuevoEstado ? '✅ Equipo marcado como en préstamo' : '✅ Equipo marcado como disponible');
    } else {
      alert('❌ Error al cambiar estado de préstamo');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('❌ Error de conexión');
  }
}
document.addEventListener("click", async function(e) {
  if (e.target.classList.contains("btn-editar")) {
    e.stopPropagation();
    const id = e.target.getAttribute("data-id");
    // Obtener datos del equipo desde la API
    const res = await fetch(`/api/equipos/${id}`);
    const eq = await res.json();

    // Abrir modal de edición (usando la función de main.js)
    openAddModal();
    document.querySelector("#add-equipo-modal h2").textContent = "Editar Equipo";
    document.getElementById("btn-equipo-submit").textContent = "Guardar cambios";

    //Cargar usuarios y luego seleccionar el usuario correcto 
    await cargarUsuarios();
    // Llenar el formulario con los datos del equipo
    document.getElementById("placa").value = eq.placa || "";
    document.getElementById("serial").value = eq.serial || "";
    document.getElementById("usuario").value = eq.usuario || "";
    document.getElementById("ubicacion").value = eq.ubicacion || "";
    document.getElementById("categoria").value = eq.categoria || "";
    document.getElementById("descripcion").value = eq.descripcion || "";
    document.getElementById("zona").value = eq.zona || "";
    document.getElementById("estado").value = eq.estado || "";
    document.getElementById("hostname").value = eq.hostname || "NO HAY HOSTNAME DISPONIBLE";
    document.getElementById("marca-modelo").value = eq.marca || "";
    document.getElementById("fecha-adquisicion").value = eq.fecha_adquisicion ? eq.fecha_adquisicion.split("T")[0] : "";
    document.getElementById("fecha-activacion").value = eq.fecha_activacion ? eq.fecha_activacion.split("T")[0] : "";

    // Guardar el id en el formulario
    document.getElementById("form-equipo").setAttribute("data-edit-id", id);
  }
});
function openAddModal() {
  const modal = document.getElementById("add-equipo-modal");
  modal.classList.remove("hidden");
  
  // Limpiar el formulario
  document.getElementById("form-equipo").reset();
  document.getElementById("form-equipo").removeAttribute("data-edit-id");
  document.querySelector("#add-equipo-modal h2").textContent = "Agregar Nuevo Equipo";
  document.getElementById("btn-equipo-submit").textContent = "Agregar";
  
  // Ocultar campos complejos por defecto
  document.getElementById("campos-complejos").style.display = "none";
  document.getElementById("es-complejo").checked = false;
}

function closeAddEquipoModal() {
  const modal = document.getElementById("add-equipo-modal");
  modal.classList.add("hidden");
}
document.getElementById("es-complejo").addEventListener("change", function() {
  const camposComplejos = document.getElementById("campos-complejos");
  if (this.checked) {
    camposComplejos.style.display = "block";
  } else {
    camposComplejos.style.display = "none";
  }
});
document.getElementById("form-equipo").addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const editId = e.target.getAttribute("data-edit-id");
  const formData = new FormData(e.target);
  
  let res, data;
  if (editId) {
    // Edición: PUT
    res = await fetch(`/api/equipos/${editId}`, {
      method: "PUT",
      body: formData
    });
  } else {
    // Creación: POST
    res = await fetch("/api/equipos", {
      method: "POST", 
      body: formData
    });
  }
  
  data = await res.json();
  if (data.success) {
    closeAddEquipoModal();
    mostrarEquipos();
    alert(editId ? "✅ Equipo actualizado" : "✅ Equipo agregado");
  } else {
    alert("❌ Error: " + data.error);
  }
});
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