// js/auth.js

document.addEventListener("DOMContentLoaded", () => {

    const isAdmin =
        localStorage.getItem("adminLogeado") === "true";

    const usuarioSesion = localStorage.getItem("usuarioSesion");

    const isLoggedIn = !!usuarioSesion;

    const requireAdmin =
        document.body?.dataset?.requireAdmin === "true";


    // ======================================================
    // 1) SI LA PÁGINA REQUIERE ADMIN
    // ======================================================

    if (requireAdmin && !isAdmin) {
        window.location.href = "login.html";
        return;
    }


    // ======================================================
    // 2) MOSTRAR / OCULTAR ELEMENTOS SOLO ADMIN
    // ======================================================

    document
        .querySelectorAll("[data-admin-only]")
        .forEach((el) => {

            if (isAdmin) {

                el.hidden = false;
                el.style.display = "";

            } else {

                el.hidden = true;
                el.style.display = "none";

            }

        });


    // ======================================================
    // 3) OBTENER DATOS DEL USUARIO
    // ======================================================

    let usuario = null;

    if (usuarioSesion) {

        try {

            usuario = JSON.parse(usuarioSesion);

        } catch (error) {

            console.error(
                "Error leyendo usuarioSesion:",
                error
            );

            localStorage.removeItem("usuarioSesion");

        }

    }


    // ======================================================
    // 4) MOSTRAR BIENVENIDA
    // ======================================================

    const bienvenida =
        document.getElementById("bienvenidoUsuario");

    const nombreUsuario =
        document.getElementById("nombreUsuario");

    if (bienvenida && nombreUsuario && usuario) {

        // Primero usamos el nombre registrado.
        // Si no existe, usamos la parte anterior al @
        // del correo como respaldo.

        const nombreMostrar =
            usuario.nombre?.trim() ||
            usuario.correo?.split("@")[0] ||
            "Usuario";

        nombreUsuario.textContent = nombreMostrar;

        bienvenida.hidden = false;
        bienvenida.style.display = "";

    }


    // ======================================================
    // 5) OCULTAR LOGIN SI EXISTE UNA SESIÓN
    // ======================================================

    const loginLink =
        document.getElementById("loginLink");

    if (loginLink) {

        loginLink.style.display =
            isLoggedIn ? "none" : "";

    }


    // ======================================================
    // 6) MOSTRAR BOTÓN SALIR SI HAY SESIÓN
    // ======================================================

    const logoutBtn =
        document.getElementById("cerrarSesionBtn");

    if (logoutBtn) {

        logoutBtn.hidden = !isLoggedIn;

        logoutBtn.style.display =
            isLoggedIn ? "" : "none";

    }


    // ======================================================
    // 7) CERRAR SESIÓN
    // ======================================================

    if (logoutBtn) {

        logoutBtn.addEventListener("click", () => {

            localStorage.removeItem("adminLogeado");
            localStorage.removeItem("usuarioSesion");

            window.location.href = "index.html";

        });

    }

});