class PagoFormHandler {
    constructor() {
        this.radios = document.querySelectorAll('input[name="metodo"]');
        this.billeterasDetalle = document.getElementById("billeteras-detalle");
        this.btnPagar = document.getElementById("btn-pagar");

        this.init();
    }

    init() {
        // Mostrar / ocultar la sección de billeteras según el radio
        this.radios.forEach(radio => {
            radio.addEventListener("change", () => this.toggleBilleterasDetalle(radio));
        });

        this.btnPagar.addEventListener("click", (e) => this.procesarPago(e));
    }

    toggleBilleterasDetalle(radio) {
        if (radio.value === "billetera") {
            this.billeterasDetalle.style.display = "block";
        } else {
            this.billeterasDetalle.style.display = "none";
        }
    }

    async procesarPago(e) {
    e.preventDefault();

    const metodoSeleccionado =
        document.querySelector('input[name="metodo"]:checked');

    const nombre =
        document.getElementById("nombre").value.trim();

    const correo =
        document.getElementById("correo").value.trim();

    if (!nombre || !correo || !metodoSeleccionado) {
        alert(
            "Por favor complete todos los campos y seleccione un método de pago."
        );
        return;
    }

    const metodoPago = metodoSeleccionado.value;

    let billeteraUsada = "";
    let tipoDocumento = "";
    let numeroDocumento = "";
    let telefono = "";

    if (metodoPago === "billetera") {
        tipoDocumento =
            document.getElementById("tipo-doc").value;

        numeroDocumento =
            document.getElementById("numero-doc").value.trim();

        telefono =
            document.getElementById("telefono").value.trim();

        billeteraUsada =
            document.getElementById("billetera-usada").value;

        if (
            !tipoDocumento ||
            !numeroDocumento ||
            !telefono ||
            !billeteraUsada
        ) {
            alert(
                "Por favor complete los datos de la billetera."
            );
            return;
        }
    }

    const funcionId =
        localStorage.getItem("funcionId");

    if (!funcionId) {
        alert(
            "No se encontró la función seleccionada."
        );
        window.location.href = "index.html#cines";
        return;
    }

    const asientosTexto =
        localStorage.getItem("asientosSeleccionados") || "";

    const asientos = asientosTexto
        .split(",")
        .map(a => a.trim())
        .filter(Boolean);

    if (asientos.length === 0) {
        alert(
            "No se encontraron asientos seleccionados."
        );
        window.location.href = "asientos.html";
        return;
    }

    let productos = [];

    try {
        productos = JSON.parse(
            localStorage.getItem("productos") || "[]"
        );
    } catch {
        productos = [];
    }

    const cantidadEntradas = asientos.length;

    try {
        this.btnPagar.disabled = true;
        this.btnPagar.textContent = "Procesando...";

        const resp = await fetch(
            `${API_URL}/api/reservas/confirmar-pago`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    funcion_id: Number(funcionId),
                    asientos,
                    cantidad_entradas: cantidadEntradas,
                    nombre_cliente: nombre,
                    correo_cliente: correo,
                    metodo_pago: metodoPago,
                    billetera:
                        metodoPago === "billetera"
                            ? billeteraUsada
                            : null,
                    tipo_documento:
                        metodoPago === "billetera"
                            ? tipoDocumento
                            : null,
                    numero_documento:
                        metodoPago === "billetera"
                            ? numeroDocumento
                            : null,
                    telefono:
                        metodoPago === "billetera"
                            ? telefono
                            : null,
                    productos
                })
            }
        );

        const data = await resp.json();

        if (resp.status === 409) {
            alert(
                `❌ ${data.error || "El asiento ya fue ocupado."}` +
                (
                    data.ocupados?.length
                        ? `\nAsientos: ${data.ocupados.join(", ")}`
                        : ""
                )
            );

            return;
        }

        if (!resp.ok) {
            throw new Error(
                data.error ||
                "No se pudo procesar el pago."
            );
        }

        localStorage.setItem(
            "reservaId",
            String(data.reservaId)
        );

        localStorage.removeItem("productos");
        localStorage.removeItem("productosResumen");
        localStorage.removeItem("totalProductos");

        this.mostrarMensajeExito();

    } catch (err) {
        console.error(
            "Error procesando pago:",
            err
        );

        alert(
            err.message ||
            "Hubo un problema al procesar el pago."
        );

    } finally {
        this.btnPagar.disabled = false;
        this.btnPagar.textContent = "Pagar";
    }
}

    mostrarMensajeExito() {

        const mensaje = document.createElement("div");

        mensaje.className = "mensaje-exito";

        mensaje.innerHTML = `
            <div class="icono">✅</div>
            <h2>¡Pago realizado con éxito!</h2>
            <p>
                Tu compra fue registrada correctamente.
                <br>
                Redirigiendo al voucher...
            </p>
        `;

        document.body.appendChild(mensaje);

        setTimeout(()=>{
            mensaje.classList.add("mostrar");
        },100);

        setTimeout(()=>{
            window.location.href="voucher.html";
        },2500);

    }
}

class BilleteraSelector {
    constructor() {
        this.billeteras = document.querySelectorAll('.opcion-pago');
        this.inputBilletera = document.getElementById('billetera-usada');

        this.init();
    }

    init() {
        this.billeteras.forEach(img => {
            img.addEventListener('click', () => this.seleccionarBilletera(img));
        });
    }

    seleccionarBilletera(img) {
        const billeteraSeleccionada = img.getAttribute('data-billetera');
        this.inputBilletera.value = billeteraSeleccionada;

        this.billeteras.forEach(i => i.classList.remove('seleccionada'));
        img.classList.add('seleccionada');

        // Mostrar QR correspondiente
        document.getElementById("yapeImagenContainer").style.display = "none";
        document.getElementById("plinImagenContainer").style.display = "none";

        if (billeteraSeleccionada === "Yape") {
            document.getElementById("yapeImagenContainer").style.display = "block";
        } else if (billeteraSeleccionada === "Plin") {
            document.getElementById("plinImagenContainer").style.display = "block";
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    new PagoFormHandler();
    new BilleteraSelector();
});
