class RegistroForm {

    constructor(formSelector) {

        this.form = document.querySelector(formSelector);

        if (!this.form) return;

        this.mensaje = document.getElementById("mensajeRegistro");

        this.nombreInput = document.getElementById("nombre");
        this.apellidosInput = document.getElementById("apellidos");
        this.correoInput = document.getElementById("correo");
        this.telefonoInput = document.getElementById("telefono");
        this.passwordInput = document.getElementById("password");
        this.confirmarPasswordInput =
            document.getElementById("confirmarPassword");

        this.submitBtn =
            this.form.querySelector('button[type="submit"]');

        this.loading = false;

        this.init();
    }

    init() {

        this.form.addEventListener(
            "submit",
            (e) => this.enviarFormulario(e)
        );

    }

    obtenerDatos() {

        return {
            nombre: this.nombreInput.value.trim(),
            apellidos: this.apellidosInput.value.trim(),
            correo: this.correoInput.value.trim(),
            telefono: this.telefonoInput.value.trim(),
            password: this.passwordInput.value,
            confirmarPassword:
                this.confirmarPasswordInput.value
        };

    }

    validarDatos(datos) {

        if (
            !datos.nombre ||
            !datos.apellidos ||
            !datos.correo ||
            !datos.telefono ||
            !datos.password ||
            !datos.confirmarPassword
        ) {

            this.mensaje.textContent =
                "Por favor completa todos los campos.";

            return false;
        }


        if (datos.password !== datos.confirmarPassword) {

            this.mensaje.textContent =
                "Las contraseñas no coinciden.";

            return false;
        }


        return true;
    }

    setLoading(loading) {

        this.loading = !!loading;

        if (this.submitBtn) {

            this.submitBtn.disabled = this.loading;

            this.submitBtn.textContent =
                this.loading
                    ? "Procesando..."
                    : "Registrarme";

        }

    }

    async enviarFormulario(e) {

        e.preventDefault();

        if (this.loading) return;

        const datos = this.obtenerDatos();

        this.mensaje.textContent = "";


        // Validar campos

        if (!this.validarDatos(datos)) {
            return;
        }


        this.setLoading(true);


        try {

            const response = await fetch(
                `${API_URL}/api/usuarios/registro`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        nombre: datos.nombre,
                        apellidos: datos.apellidos,
                        correo: datos.correo,
                        telefono: datos.telefono,
                        password: datos.password
                    })
                }
            );


            const data = await response.json();


            // Error del backend

            if (!response.ok) {

                this.mensaje.textContent =
                    data.mensaje ||
                    "No se pudo crear la cuenta.";

                return;
            }


            // Registro exitoso

            alert("Cuenta creada correctamente.");

            window.location.href = "login.html";


        } catch (error) {

            console.error(
                "Error registrando usuario:",
                error
            );

            this.mensaje.textContent =
                "Error de conexión con el servidor.";

        } finally {

            this.setLoading(false);

        }

    }

}

document.addEventListener(
    "DOMContentLoaded",
    () => {

        new RegistroForm("#RegistroForm");

    }
);