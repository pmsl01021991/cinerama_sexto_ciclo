const params = new URLSearchParams(window.location.search);
const codigo = params.get("pelicula");

const infoPeliculas = {
    elAfinador: {
        titulo: "EL AFINADOR",
        director: "DANIEL ROHER.",
        duracion: "01:47:00 min",
        estreno: "2026-06-25",
        reparto: "LEO WOODALL, DUSTIN HOFFMAN, ALISEN RICHMOND-PECK.",
        sinopsis: "HARRY HOROWITZ ES UN VETERANO AFINADOR DE PIANOS QUE TRABAJA JUNTO A NIKI, SU LEAL Y TALENTOSO APRENDIZ, QUE PADECE HIPERACUSIA, UNA RARA CONDICIÓN QUE LE PROVOCA PERCIBIR LOS SONIDOS A UN VOLUMEN EXAGERADAMENTE ALTO, LO QUE LE OBLIGA A USAR TAPONES PARA LOS OÍDOS CONSTANTEMENTE. CUANDO EL JOVEN DESCUBRE UNA APTITUD INESPERADA PARA ABRIR CAJAS FUERTES, SE VERÁ INVOLUCRADO EN EL PELIGROSO MUNDO DEL CRIMEN Y SU TRANQUILA VIDA CAMBIARÁ POR COMPLETO.",
        poster: "imagenes/el_afinador.jpg",
        categorias: ["MAYORES DE 14", "ANIMADO", "BF"],
        trailer: "videos/el_afinador.mp4"
    },

    superGirl: {
        titulo: "SUPER GIRL",
        director: "CRAIG GILLESPIE.",
        duracion: "01:48:00 min",
        estreno: "2026-06-24",
        reparto: "MILLY ALCOCK, DAVID CORENSWET, EVE RIDLEY.",
        sinopsis: "KARA, LA PRIMA DE SUPERMAN, SE HA IDO HACIENDO MÁS FUERTE CON EL PASO DE LOS AÑOS Y TAMBIÉN DEBIDO A LA CAÍDA DE KRYPTON. MIENTRAS VA VIAJANDO POR DIFERENTES LUGARES, CONOCE A RUTHYE, UNA JOVEN QUE BUSCA VENGANZA POR EL ASESINATO DE SU PADRE.",
        poster: "imagenes/super_girl.jpg",
        categorias: ["TODO ESPECTADOR", "AVENTURA", "FAMILIAR"],
        trailer: "videos/super_girl.mp4"
    },

    toyStory: {
        titulo: "TOY STORY",
        director: "MCKENNA HARRIS, ANDREW STANTON.",
        duracion: "01:42:00 min",
        estreno: "2026-06-17",
        reparto: "TOM HANKS, KEANU REEVES, JOAN CUSACK.",
        sinopsis: "LOS JUGUETES ESTÁN DE VUELTA. ESTA VEZ, BUZZ LIGHTYEAR, WOODY, JESSIE Y EL RESTO DE LA PANDILLA SE ENFRENTAN A UN NUEVO RETO CUANDO CONOCEN A LILYPAD, UNA NUEVA TABLET QUE LLEGA CON SUS PROPIAS IDEAS DISRUPTIVAS SOBRE LO QUE ES MEJOR PARA BONNIE. ¿VOLVERÁ A SER LO MISMO LA HORA DE JUGAR?",
        poster: "imagenes/toy_story.webp",
        categorias: ["TODO ESPECTADOR", "ANIMACION", "CINECOLOR"],
        trailer: "videos/toy_story.mp4"
    },

    diaRevelacion: {
        titulo: "EL DIA DE LA REVELACION",
        director: "STEVEN SPIELBERG",
        duracion: "02:25:00 min",
        estreno: "2026-06-10",
        reparto: "EMILY BLUNT, JOSH O'CONNOR, COLIN FIRTH.",
        sinopsis: "EN UN FUTURO NO MUY LEJANO, LA HUMANIDAD ESTÁ A PUNTO DE DESCRIBIR LA VERDAD SOBRE LA EXISTENCIA DE EXTRATERRESTRES, UN SECRETO QUE HA PERMANECIDO OCULTO DURANTE VARIAS DÉCADAS. MIENTRAS MILLONES DE PERSONAS SE PREPARAN PARA RECIBIR LA REVELACIÓN, ALGUNAS VIEJAS CREENCIAS SE VEN CUESTIONADAS, Y LA FORMA EN LA QUE ENTENDEMOS EL UNIVERSO EMPIEZA A CAMBIAR. ENTRE CONSPIRACIONES, AVANCES DE LA TECNOLOGÍA Y ENCUENTROS INESPERADOS, LA REVELACIÓN PROMETE CAMBIAR VIDAS, RELACIONES Y LA PROPIA PERCEPCIÓN DE NUESTRO LUGAR EN EL UNIVERSO PARA SIEMPRE.",
        poster: "imagenes/el_dia_de_la_revelacion.webp",
        categorias: ["MAYORES DE 14", "ACCION", "BF"],
        trailer: "videos/dia_revelacion.mp4"
    }
};

const data = infoPeliculas[codigo];

// Cargar datos a la página
if(data){
    document.getElementById("poster-pelicula").src = data.poster;
    document.getElementById("titulo-pelicula").textContent = data.titulo;

    document.getElementById("director").textContent = data.director;
    document.getElementById("duracion").textContent = data.duracion;
    document.getElementById("estreno").textContent = data.estreno;
    document.getElementById("reparto").textContent = data.reparto;
    document.getElementById("sinopsis").textContent = data.sinopsis;

    // Categorías
    document.getElementById("categoria-1").textContent = data.categorias[0] || "";
    document.getElementById("categoria-2").textContent = data.categorias[1] || "";
    document.getElementById("categoria-3").textContent = data.categorias[2] || "";

    // Trailer
    const btn = document.getElementById("btnTrailer");

        btn.onclick = () => {
            const video = document.getElementById("trailerVideo");

            video.src = data.trailer;
            document.getElementById("trailerModal").style.display = "flex";

            video.play();
        };

        // CERRAR MODAL DEL TRAILER
        const modal = document.getElementById("trailerModal");
        const cerrar = document.querySelector(".close");
        const video = document.getElementById("trailerVideo");

        cerrar.onclick = () => {
            video.pause();
            video.currentTime = 0;
            modal.style.display = "none";
        };

        modal.onclick = (event) => {
            if (event.target === modal) {
                video.pause();
                video.currentTime = 0;
                modal.style.display = "none";
            }
        };
    }


class BtnHoraHandler {
    constructor(selector) {
        this.buttons = document.querySelectorAll(selector);
        this.peliculasInfo = this.getPeliculasInfo();
        this.init();
    }

    init() {
        this.buttons.forEach(btn => {
            btn.addEventListener('click', (event) => this.handleClick(event));
        });
    }

    async handleClick(event) {
    const button = event.currentTarget;

    const horarioSeleccionado = button.getAttribute("data-hora");
    const tipoCine = button.getAttribute("data-cine");

    const parametro = new URLSearchParams(window.location.search);
    const codigoPelicula = parametro.get("pelicula");

    const data = this.peliculasInfo[codigoPelicula];

    if (!data) {
        alert("Película no encontrada.");
        return;
    }

    const reservaId = localStorage.getItem("reservaId");

    if (!reservaId) {
        alert("Selecciona primero un cine.");
        window.location.href = "index.html#cines";
        return;
    }

    const dataAnterior =
        JSON.parse(localStorage.getItem("dataCine")) || {};

    const cine = dataAnterior.cine;

    if (!cine) {
        alert("No se encontró el cine seleccionado.");
        window.location.href = "index.html#cines";
        return;
    }

    try {

        const respFunciones = await fetch(
            `${API_URL}/api/reservas/funciones?cine=${encodeURIComponent(cine)}`
        );

        if (!respFunciones.ok) {
            throw new Error(
                `No se pudieron obtener las funciones. HTTP ${respFunciones.status}`
            );
        }

        const funciones = await respFunciones.json();

        const convertirHora = hora => {
            const partes = String(hora).split(":");

            const horas = Number(partes[0]);
            const minutos = partes[1];

            const periodo = horas >= 12 ? "pm" : "am";
            const hora12 = horas % 12 || 12;

            return `${String(hora12).padStart(2, "0")}:${minutos} ${periodo}`;
        };

        const funcion = funciones.find(f => {

            const peliculaBD =
                String(f.pelicula_titulo || "").trim().toUpperCase();

            const peliculaSeleccionada =
                String(data.titulo || "").trim().toUpperCase();

            const tipoBD =
                String(f.tipo_cine || "").trim().toUpperCase();

            const tipoSeleccionado =
                String(tipoCine || "").trim().toUpperCase();

            const horaBD =
                convertirHora(f.hora).trim().toLowerCase();

            const horaSeleccionada =
                String(horarioSeleccionado || "").trim().toLowerCase();

            return (
                peliculaBD === peliculaSeleccionada &&
                tipoBD === tipoSeleccionado &&
                horaBD === horaSeleccionada
            );
        });

        if (!funcion) {
            console.error("❌ No se encontró coincidencia.");

            alert("No se encontró la función seleccionada.");
            return;
        }

        console.log("✅ FUNCIÓN ENCONTRADA:", funcion);

        const fechaFuncion = funcion.fecha
            ? String(funcion.fecha).substring(0, 10)
            : "";

        localStorage.setItem(
            "dataCine",
            JSON.stringify({
                ...dataAnterior,
                ...data,
                cine: cine,
                titulo: funcion.pelicula_titulo,
                sala: funcion.sala,
                horario: funcion.hora,
                tipoCine: funcion.tipo_cine,
                funcionId: funcion.id,
                fechaFuncion: fechaFuncion,
                precio: funcion.precio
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

        const respReserva = await fetch(
            `${API_URL}/api/reservas/${reservaId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    funcion_id: funcion.id,
                    pelicula_codigo: codigoPelicula,
                    pelicula_titulo: funcion.pelicula_titulo,
                    tipo_cine: funcion.tipo_cine,
                    sala: funcion.sala,
                    horario: funcion.hora
                })
            }
        );

        if (!respReserva.ok) {
            const errorData =
                await respReserva.json().catch(() => ({}));

            console.error("Error backend:", errorData);

            throw new Error(
                errorData.error ||
                "No se pudo actualizar la reserva."
            );
        }

        console.log("✅ Reserva actualizada correctamente.");

        window.location.href = "asientos.html";

    } catch (error) {

        console.error("❌ Error actualizando reserva:", error);

        alert("No se pudo actualizar la reserva.");
    }
}

    getPeliculasInfo() {
        return {
            elAfinador: {
                titulo: "EL AFINADOR",
                director: "DANIEL ROHER.",
                duracion: "01:47:00",
                estreno: "2026-06-25",
                reparto: "LEO WOODALL, DUSTIN HOFFMAN, ALISEN RICHMOND-PECK.",
                sinopsis: "HARRY HOROWITZ ES UN VETERANO AFINADOR DE PIANOS QUE TRABAJA JUNTO A NIKI, SU LEAL Y TALENTOSO APRENDIZ, QUE PADECE HIPERACUSIA, UNA RARA CONDICIÓN QUE LE PROVOCA PERCIBIR LOS SONIDOS A UN VOLUMEN EXAGERADAMENTE ALTO, LO QUE LE OBLIGA A USAR TAPONES PARA LOS OÍDOS CONSTANTEMENTE. CUANDO EL JOVEN DESCUBRE UNA APTITUD INESPERADA PARA ABRIR CAJAS FUERTES, SE VERÁ INVOLUCRADO EN EL PELIGROSO MUNDO DEL CRIMEN Y SU TRANQUILA VIDA CAMBIARÁ POR COMPLETO.",
                poster: "imagenes/el_afinador.jpg",
                categorias: ["MAYORES DE 14", "ANIMADO", "BF"],
                trailer: "videos/el_afinador.mp4",
                sala: "01",
                url: "info.html?pelicula=elAfinador"
            },

            superGirl: {
                titulo: "SUPER GIRL",
                director: "CRAIG GILLESPIE.",
                duracion: "01:48:00",
                estreno: "2026-06-24",
                reparto: "MILLY ALCOCK, DAVID CORENSWET, EVE RIDLEY.",
                sinopsis: "KARA, LA PRIMA DE SUPERMAN, SE HA IDO HACIENDO MÁS FUERTE CON EL PASO DE LOS AÑOS Y TAMBIÉN DEBIDO A LA CAÍDA DE KRYPTON. MIENTRAS VA VIAJANDO POR DIFERENTES LUGARES, CONOCE A RUTHYE, UNA JOVEN QUE BUSCA VENGANZA POR EL ASESINATO DE SU PADRE.",
                poster: "imagenes/super_girl.jpg",
                categorias: ["TODO ESPECTADOR", "AVENTURA", "FAMILIAR"],
                trailer: "videos/super_girl.mp4",
                sala: "02",
                url: "info.html?pelicula=superGirl"
            },

            toyStory: {
                titulo: "TOY STORY",
                director: "MCKENNA HARRIS, ANDREW STANTON.",
                duracion: "01:42:00",
                estreno: "2026-06-17",
                reparto: "TOM HANKS, KEANU REEVES, JOAN CUSACK.",
                sinopsis: "LOS JUGUETES ESTÁN DE VUELTA. ESTA VEZ, BUZZ LIGHTYEAR, WOODY, JESSIE Y EL RESTO DE LA PANDILLA SE ENFRENTAN A UN NUEVO RETO CUANDO CONOCEN A LILYPAD, UNA NUEVA TABLET QUE LLEGA CON SUS PROPIAS IDEAS DISRUPTIVAS SOBRE LO QUE ES MEJOR PARA BONNIE. ¿VOLVERÁ A SER LO MISMO LA HORA DE JUGAR?",
                poster: "imagenes/toy_story.webp",
                categorias: ["TODO ESPECTADOR", "ANIMACION", "CINECOLOR"],
                trailer: "videos/toy_story.mp4",
                sala: "03",
                url: "info.html?pelicula=toyStory"
            },

            diaRevelacion: {
                titulo: "EL DIA DE LA REVELACION",
                director: "STEVEN SPIELBERG",
                duracion: "02:25:00",
                estreno: "2026-06-10",
                reparto: "EMILY BLUNT, JOSH O'CONNOR, COLIN FIRTH.",
                sinopsis: "EN UN FUTURO NO MUY LEJANO, LA HUMANIDAD ESTÁ A PUNTO DE DESCRIBIR LA VERDAD SOBRE LA EXISTENCIA DE EXTRATERRESTRES, UN SECRETO QUE HA PERMANECIDO OCULTO DURANTE VARIAS DÉCADAS.",
                poster: "imagenes/el_dia_de_la_revelacion.webp",
                categorias: ["MAYORES DE 14", "ACCION", "BF"],
                trailer: "videos/dia_revelacion.mp4",
                sala: "04",
                url: "info.html?pelicula=diaRevelacion"
            }
        };
    }
}

// Inicialización
const btnHoraHandler = new BtnHoraHandler('.btn-hora');

// ===============================
// FILTRAR HORARIOS (SOLO 1 POR 2D / 3D)
// ===============================
class HorarioFiltro {
    constructor(selector) {
        this.botones = document.querySelectorAll(selector);
        this.visto = {
            "2D": false,
            "3D": false
        };
        this.filtrar();
    }

    filtrar() {
        this.botones.forEach(btn => {
            const tipo = btn.getAttribute("data-cine");

            if (!this.visto[tipo]) {
                // primer horario encontrado → se queda
                this.visto[tipo] = true;
            } else {
                // los demás se ocultan
                btn.style.display = "none";
            }
        });
    }
}

// Inicialización (NO afecta a tu lógica existente)
document.addEventListener("DOMContentLoaded", () => {
    new HorarioFiltro(".btn-hora");
});

