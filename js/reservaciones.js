class AdminPanel {
  constructor() {
    this.adminLogeado = localStorage.getItem("adminLogeado") === "true";
    this.cerrarBtn = document.getElementById("cerrarSesionPanel");
    this.contenedor = document.getElementById("contenedor-reservaciones");
    this.adminData = null;
    this.init();
  }

  init() {
    if (!this.adminLogeado) {
      alert("Acceso restringido. Solo administradores.");
      window.location.href = "index.html";
      return;
    }

    this.mostrarBotonCerrarSesion();
    this.crearBotonesPanel();
    this.crearContenedorDatos();
  }

  mostrarBotonCerrarSesion() {
    if (this.cerrarBtn) {
      this.cerrarBtn.hidden = false;
      this.cerrarBtn.addEventListener("click", () => {
        localStorage.removeItem("adminLogeado");
        window.location.href = "index.html";
      });
    }
  }

  crearBotonesPanel() {
    const btnGroup = document.createElement("div");
    btnGroup.classList.add("btn-group");

    const btnReservaciones = this.crearBoton(
      "Ver Reservaciones",
      () => this.renderData("reservaciones")
    );

    const btnMensajes = this.crearBoton(
      "Ver Mensajes de Contacto",
      () => this.renderData("mensajes")
    );

    btnGroup.appendChild(btnReservaciones);
    btnGroup.appendChild(btnMensajes);
    this.contenedor.appendChild(btnGroup);
  }

  crearBoton(texto, onClick) {
    const btn = document.createElement("button");
    btn.textContent = texto;
    btn.classList.add("btn-panel");
    btn.addEventListener("click", onClick);
    return btn;
  }

  crearContenedorDatos() {
    this.adminData = document.createElement("div");
    this.adminData.id = "adminData";
    this.contenedor.appendChild(this.adminData);
  }

  formatearFecha(fecha) {
      if (!fecha) return "-";

      const date = new Date(fecha);

      if (isNaN(date.getTime())) {
          return fecha;
      }

      const fechaFormateada = date.toLocaleDateString("es-PE", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric"
      });

      const horaFormateada = date.toLocaleTimeString("es-PE", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
      });

      return `${fechaFormateada} ${horaFormateada}`;
  }

  async obtenerDatos(tipo) {
    try {
      if (tipo === "reservaciones") {
        const r = await fetch(`${API_URL}/api/admin/reservas`);
        return await r.json();
      }

      if (tipo === "mensajes") {
        const r = await fetch(`${API_URL}/api/contacto`);
        return await r.json();
      }

      return [];
    } catch (error) {
      console.error("Error obteniendo datos:", error);
      return [];
    }
  }

  async renderData(tipo) {
    this.adminData.innerHTML = "Cargando datos...";

    const datos = await this.obtenerDatos(tipo);

    if (!datos || datos.length === 0) {
      this.adminData.textContent = "No hay datos disponibles.";
      return;
    }

    this.adminData.innerHTML = "";

    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.placeholder = "Buscar...";
    searchInput.style.padding = "8px";
    searchInput.style.marginBottom = "10px";
    searchInput.style.width = "100%";
    searchInput.style.border = "1px solid #ccc";
    searchInput.style.borderRadius = "5px";
    this.adminData.appendChild(searchInput);

    const tableContainer = document.createElement("div");
    tableContainer.classList.add("table-container");

    const table = document.createElement("table");
    table.classList.add("table-admin");

    let headers = [];
    if (tipo === "reservaciones") {
      headers = ["#", "Usuario", "Película", "Cine", "Fecha"];

    } else {
      headers = ["#", "Nombre", "Email", "Cine", "Asunto", "Mensaje", "Fecha"];
    }

    const thead = document.createElement("thead");
    const trHead = document.createElement("tr");

    headers.forEach(h => {
      const th = document.createElement("th");
      th.textContent = h;
      trHead.appendChild(th);
    });

    thead.appendChild(trHead);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    datos.forEach((item, index) => {
      const tr = document.createElement("tr");

  if (tipo === "reservaciones") {
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${item.nombre_cliente ?? "-"}</td>
      <td>${item.pelicula_titulo ?? "-"}</td>
      <td>${item.cine ?? "-"}</td>
      <td>${this.formatearFecha(item.fecha_creacion)}</td>
  `;
  }

 else {
        tr.innerHTML = `
          <td>${index + 1}</td>
          <td>${item.nombre ?? ""} ${item.apellidos ?? ""}</td>
          <td>${item.email ?? "-"}</td>
          <td>${item.cine ?? "-"}</td>
          <td>${item.asunto ?? "-"}</td>
          <td>${item.mensaje ?? "-"}</td>
          <td>${item.fecha ?? "-"}</td>
        `;
      }

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    tableContainer.appendChild(table);
    this.adminData.appendChild(tableContainer);

    // Filtro en vivo
    searchInput.addEventListener("input", () => {
      const filter = searchInput.value.toLowerCase();
      const rows = tbody.getElementsByTagName("tr");

      for (let row of rows) {
        row.style.display = row.textContent.toLowerCase().includes(filter)
          ? ""
          : "none";
      }
    });
  }
}

// Inicializar panel admin
document.addEventListener("DOMContentLoaded", () => new AdminPanel());

// Menú hamburguesa
const hamburger = document.getElementById("hamburger");
const navMenu = document.getElementById("nav-menu");

hamburger.addEventListener("click", () => {
  navMenu.classList.toggle("active");
});
