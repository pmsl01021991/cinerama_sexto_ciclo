class Slider {
    constructor(selector, interval = 3000) {
        this.slides = document.querySelectorAll(`${selector} .slide`);
        this.currentSlide = 0;
        this.interval = interval;
        this.start();
    }

    showSlide(index) {
        this.slides.forEach((slide, i) => {
            slide.classList.toggle('active', i === index);
        });
    }

    nextSlide() {
        this.currentSlide = (this.currentSlide + 1) % this.slides.length;
        this.showSlide(this.currentSlide);
    }

    start() {
        this.showSlide(this.currentSlide);
        setInterval(() => this.nextSlide(), this.interval);
    }
}

// Inicialización
const slider = new Slider('.slider');


// Menú hamburguesa
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');


hamburger.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    document.body.classList.toggle('menu-open'); // 🔥 Esto es lo que hace que el slider se mueva
});

class TrailerModal {
    constructor(modalSelector, videoSelector, closeSelector) {
        this.modal = document.querySelector(modalSelector);
        this.trailerVideo = document.querySelector(videoSelector);
        this.closeButton = document.querySelector(closeSelector);

        // Cerrar modal al hacer click en la X
        this.closeButton.addEventListener('click', () => this.closeModal());

        // Cerrar modal al hacer click fuera del contenido
        window.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });
    }

    openModal(videoUrl) {
            this.trailerVideo.src = videoUrl;
            this.modal.style.display = 'flex';

            // Empezar desde el inicio
            this.trailerVideo.currentTime = 0;

            // Reproducir
            this.trailerVideo.play();
        }

        closeModal() {
            // Pausar el video
            this.trailerVideo.pause();

            // Regresar al inicio
            this.trailerVideo.currentTime = 0;

            // Cerrar modal
            this.modal.style.display = 'none';

            // Quitar el video cargado
            this.trailerVideo.removeAttribute('src');
            this.trailerVideo.load();
        }
}

// Crear instancia del modal
const trailerModal = new TrailerModal('#trailerModal', '#trailerVideo', '.close');

// Seleccionar todos los botones de trailer
const trailerButtons = document.querySelectorAll('.btn-trailer');

// Asignar evento click a cada botón
trailerButtons.forEach(button => {
    button.addEventListener('click', () => {
        const videoUrl = button.getAttribute('data-video');
        trailerModal.openModal(videoUrl);
    });
});

document.addEventListener("DOMContentLoaded", async () => {

    try {
        const dataCine = JSON.parse(localStorage.getItem("dataCine")) || {};
        const cine = dataCine.cine;

        if (!cine) {
            alert("No se encontró el cine seleccionado.");
            window.location.href = "index.html#cines";
            return;
        }

        const resp = await fetch(
            `${API_URL}/api/reservas/funciones?cine=${encodeURIComponent(cine)}`
        );

        if (!resp.ok) {
            throw new Error("No se pudieron obtener las funciones.");
        }

        const funciones = await resp.json();

        document.querySelectorAll(".pelicula").forEach(pelicula => {

            const titulo = pelicula
                .querySelector(".btn-info")
                ?.href
                ?.match(/pelicula=([^&]+)/)?.[1];

            if (!titulo) return;

            const horarios = pelicula.querySelector(".horarios");

            if (!horarios) return;

            horarios.innerHTML = "";

            const funcionesPelicula = funciones.filter(
                funcion =>
                    funcion.pelicula_codigo === titulo
            );

            funcionesPelicula.forEach(funcion => {

                const boton = document.createElement("button");

                boton.className = "btn-funcion";

                boton.dataset.funcionId = funcion.id;
                boton.dataset.titulo = funcion.pelicula_titulo;
                boton.dataset.sala = funcion.sala;
                boton.dataset.horario = funcion.hora;
                boton.dataset.tipo = funcion.tipo_cine;
                boton.dataset.fecha = funcion.fecha;

                boton.textContent = funcion.hora;

                boton.addEventListener("click", () => {

                    const cinePrevio =
                        JSON.parse(localStorage.getItem("dataCine")) || {};

                    localStorage.setItem(
                        "dataCine",
                        JSON.stringify({
                            ...cinePrevio,
                            titulo: funcion.pelicula_titulo,
                            peliculaCodigo: funcion.pelicula_codigo,
                            sala: funcion.sala,
                            horario: funcion.hora,
                            tipoCine: funcion.tipo_cine,
                            funcionId: funcion.id,
                            fechaFuncion: funcion.fecha
                        })
                    );

                    localStorage.setItem(
                        "funcionId",
                        funcion.id
                    );

                    localStorage.setItem(
                        "horarioSeleccionado",
                        funcion.hora
                    );

                    localStorage.setItem(
                        "tipoCine",
                        funcion.tipo_cine
                    );

                    window.location.href = "asientos.html";
                });

                horarios.appendChild(boton);
            });
        });

    } catch (error) {

        console.error("Error cargando funciones:", error);

        alert(
            "No se pudieron cargar los horarios disponibles."
        );
    }
});


