// js/login.js

// Inicializa EmailJS SOLO en la página de login
document.addEventListener("DOMContentLoaded", () => {
  const isLoginPage = !!document.getElementById("LoginForm");
  if (isLoginPage && window.emailjs && typeof emailjs.init === "function") {
    try { emailjs.init("nFJQXJun_0mdXBQ6U"); } catch (_) {}
  }

  // Validación de acceso administrador con modal
  const requireAdmin = document.body?.dataset?.requireAdmin === "true";
  if (requireAdmin && localStorage.getItem("adminLogeado") !== "true") {
    // Guardamos un flag para mostrar el modal en index.html
    localStorage.setItem("showRestrictedModal", "true");
    window.location.href = "index.html";
  }
});

class LoginForm {
  constructor(formSelector) {
    this.form = document.querySelector(formSelector);
    this.usuarioInput = document.getElementById("usuario");
    this.passwordInput = document.getElementById("password");
    this.mensajeError = document.getElementById("mensajeError");
    this.submitBtn = this.form?.querySelector('button[type="submit"]');
    this.loading = false;
    this.init();
  }

  init() {
    if (!this.form) return;
    this.form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.enviarFormulario();
    });
  }

  setLoading(loading) {
    this.loading = !!loading;
    if (this.submitBtn) {
      this.submitBtn.disabled = this.loading;
      this.submitBtn.textContent = this.loading ? "Procesando..." : "Iniciar sesión";
    }
  }

  async enviarFormulario() {
  if (this.loading) return;

  const user = (this.usuarioInput?.value || "").trim();
  const pass = (this.passwordInput?.value || "").trim();

  if (!user || !pass) {
    this.mensajeError.textContent =
      "Por favor completa todos los campos.";
    return;
  }

  if (typeof grecaptcha === "undefined") {
    this.mensajeError.textContent =
      "No se pudo cargar el captcha. Recarga la página.";
    return;
  }

  const token = grecaptcha.getResponse();

  if (!token) {
    this.mensajeError.textContent = "Completa el captcha.";
    return;
  }

  this.setLoading(true);
  this.mensajeError.textContent = "";

  try {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        usuario: user,
        password: pass,
        "g-recaptcha-response": token,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      this.mensajeError.textContent =
        data.mensaje || "Usuario o contraseña incorrectos.";

      try {
        grecaptcha.reset();
      } catch (_) {}

      return;
    }

    localStorage.setItem("adminLogeado", data.usuario?.rol === "ADMIN" ? "true" : "false");

    localStorage.setItem(
      "usuarioSesion",
      JSON.stringify(data.usuario)
    );

    try {
      grecaptcha.reset();
    } catch (_) {}

    window.location.href = "index.html";

    localStorage.setItem("adminLogeado", "true");

    localStorage.setItem(
      "usuarioSesion",
      JSON.stringify(data.usuario)
    );

    try {
      grecaptcha.reset();
    } catch (_) {}

    window.location.href = "index.html";

  } catch (err) {
    console.error("Fetch error:", err);

    this.mensajeError.textContent =
      "Error de conexión con el servidor.";

    try {
      grecaptcha.reset();
    } catch (_) {}

  } finally {
    this.setLoading(false);
  }
}
}

new LoginForm("#LoginForm");

// Panel de administración
class AdminPanel {
  constructor() {
    this.logoutButton = document.getElementById("cerrarSesionBtn");
    this.initEventos();
  }

  initEventos() {
    if (this.logoutButton) {
      this.logoutButton.addEventListener("click", () => this.cerrarSesion());
    }
  }

  cerrarSesion() {
    localStorage.removeItem("adminLogeado");
    localStorage.removeItem("usuarioSesion");
    window.location.href = "index.html";
  }
}

if (document.getElementById("cerrarSesionBtn")) {
  new AdminPanel();
}

class RestrictedModal {
    constructor() {
        this.init();
    }

    init() {
        if (localStorage.getItem("showRestrictedModal") !== "true") {
            return;
        }

        localStorage.removeItem("showRestrictedModal");

        const modal = document.createElement("div");
        modal.id = "restrictedModal";
        modal.style.position = "fixed";
        modal.style.top = "0";
        modal.style.left = "0";
        modal.style.width = "100%";
        modal.style.height = "100%";
        modal.style.background = "rgba(0,0,0,0.5)";
        modal.style.display = "flex";
        modal.style.alignItems = "center";
        modal.style.justifyContent = "center";
        modal.style.zIndex = "9999";

        const content = document.createElement("div");
        content.style.background = "#fff";
        content.style.padding = "2rem";
        content.style.borderRadius = "8px";
        content.style.textAlign = "center";
        content.innerHTML = `
            <h2>⚠️ Cuidado</h2>
            <p>Acceso restringido. Solo administradores pueden entrar.</p>
            <button id="closeModalBtn" style="margin-top:1rem;padding:0.5rem 1rem;">
                Cerrar
            </button>
        `;

        modal.appendChild(content);
        document.body.appendChild(modal);

        document
            .getElementById("closeModalBtn")
            .addEventListener("click", () => {
                modal.remove();
            });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    new RestrictedModal();
});
