class CineReserva {
    constructor() {
        this.botones = document.querySelectorAll(".btn-cartelera");
        this.init();
    }

    init() {
        this.botones.forEach(boton => {
            boton.addEventListener("click", (e) => {
                this.seleccionarCine(e, boton);
            });
        });
    }

    seleccionarCine(e, boton) {
    e.preventDefault();

    const cineSeleccionado = boton.getAttribute("data-cine");

    if (!cineSeleccionado) return;

    localStorage.setItem(
        "dataCine",
        JSON.stringify({
            cine: cineSeleccionado
        })
    );

    // No debe existir una reserva anterior
    localStorage.removeItem("reservaId");

    window.location.href = "cartelera.html";
}
}

class RestrictedToast {
    constructor() {
        this.init();
    }

    init() {
        if (localStorage.getItem("showRestrictedToast") !== "true") {
            return;
        }

        localStorage.removeItem("showRestrictedToast");

        const toast = document.createElement("div");

        toast.textContent = "⚠️ Cuidado: acceso restringido";
        toast.style.position = "fixed";
        toast.style.top = "20px";
        toast.style.left = "50%";
        toast.style.transform = "translateX(-50%)";
        toast.style.background = "#ff4d4d";
        toast.style.color = "white";
        toast.style.padding = "14px 28px";
        toast.style.borderRadius = "10px";
        toast.style.fontFamily = "Arial, sans-serif";
        toast.style.fontSize = "16px";
        toast.style.fontWeight = "bold";
        toast.style.boxShadow = "0 4px 12px rgba(0,0,0,0.2)";
        toast.style.zIndex = "9999";
        toast.style.opacity = "0";
        toast.style.transition =
            "opacity 0.5s ease, transform 0.5s ease";

        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            toast.style.opacity = "1";
            toast.style.transform =
                "translateX(-50%) translateY(0)";
        });

        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform =
                "translateX(-50%) translateY(-20px)";

            setTimeout(() => {
                toast.remove();
            }, 500);
        }, 3000);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    new CineReserva();
    new RestrictedToast();
});