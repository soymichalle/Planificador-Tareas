// * Se importan las clases y módulos necesarios
import { notificarError, notificarExito, confirmarAccion } from "./alertas.js";
import { gestor, gestorOcurrencias, actualizarVistasActividades } from "./views/taskView.js";
import "./views/calendarView.js"
import { prepararEdicion } from "./taskNew.js";
import { obtenerFraseDelDia } from "./views/phraseView.js";

import { cargarCategorias } from "./data/categories.js";
//import { cargarEstados } from "./estados.js";

document.addEventListener("DOMContentLoaded", () => {
    cargarCategorias();
    //cargarEstados();
});

// * Lógica próximamente

// * Se definen variables y constantes
const enlaces = document.querySelectorAll(".sidebar-link");
const vistas = document.querySelectorAll(".vista");
const contenedorTareas = document.getElementById("contenedor-tareas");
const inicio = document.getElementById("inicio");

const botonTema = document.getElementById("boton-tema");
const iconoTema = document.getElementById("icono-tema");

const buscadorTareas = document.getElementById("buscador-tareas");
const resultadosBusqueda = document.getElementById("resultados-busqueda");

// * Variables para controlar las sugerencias
let tareasSugeridas = [];
let indiceActivo = -1;

// * Función para mostrar u ocultar vistas
function navegar() {

    // * Obtener la vista seleccionada
    const id = window.location.hash || "#inicio";

    // * Ocultar todas las vistas
    vistas.forEach(vista => {
        vista.classList.remove("activa");
    });

    // * Mostrar la vista seleccionada
    const vistaActual = document.querySelector(id);

    if (vistaActual && vistaActual.classList.contains("vista")) {
        vistaActual.classList.add("activa");
    }

    // * Actualizar enlace activo
    enlaces.forEach(enlace => {
        enlace.classList.toggle(
            "activo",
            enlace.getAttribute("href") === id
        );
    });

}

// * Cerrar el desplegable
function cerrarResultados() {

    resultadosBusqueda.classList.remove("mostrar");

    buscadorTareas.setAttribute("aria-expanded", "false");
    buscadorTareas.removeAttribute("aria-activedescendant");

    indiceActivo = -1;

}


// * Actualizar la sugerencia activa
function actualizarSugerenciaActiva() {

    const opciones = resultadosBusqueda.querySelectorAll(".resultado-item");

    opciones.forEach((opcion, indice) => {

        const activa = indice === indiceActivo;

        opcion.classList.toggle("seleccionado", activa);

        opcion.setAttribute("aria-selected", activa);

    });

    // * Informar cuál es la sugerencia activa
    if (indiceActivo >= 0 && opciones[indiceActivo]) {

        const opcionActiva = opciones[indiceActivo];

        buscadorTareas.setAttribute(
            "aria-activedescendant",
            opcionActiva.id
        );

        opcionActiva.scrollIntoView({
            block: "nearest"
        });

    } else {

        buscadorTareas.removeAttribute("aria-activedescendant");

    }

}


// * Seleccionar una tarea
function seleccionarTarea(tareaId) {

    const tarea = gestor.obtenerTareaPorId(Number(tareaId));

    if (!tarea) return;

    buscadorTareas.value = tarea.titulo;

    cerrarResultados();

    buscadorTareas.focus();

}

// * Eventos

// * Detectar navegación
window.addEventListener("hashchange", navegar);

// * Evento para gestionar las cards de tareas
contenedorTareas.addEventListener("click", async (event) => {

    let huboCambio = false;

    // * Marcar y desmarcar tarea
    const botonCompletar = event.target.closest(".boton-completar");

    if (botonCompletar) {

        const actividadId = Number(botonCompletar.dataset.id);
        const tipoActividad = botonCompletar.dataset.tipo;

        if (tipoActividad === "tarea") {

            huboCambio = gestor.completarTarea(actividadId);

        } else if (tipoActividad === "ocurrencia") {

            const ocurrencia = gestorOcurrencias.obtenerOcurrenciaPorId(
                actividadId
            );

            if (ocurrencia?.estado === "completada") {

                huboCambio = gestorOcurrencias.deshacerCumplimiento(actividadId);

            } else {

                huboCambio = gestorOcurrencias.completarOcurrencia(actividadId);

            }

        }

    }

    // * Editar tarea
    const botonEditar = event.target.closest(".boton-editar");

    if (botonEditar) {

        const actividadId = Number(botonEditar.dataset.id);
        const tipoActividad = botonEditar.dataset.tipo;

        if (tipoActividad === "tarea") {

            prepararEdicion(actividadId);

        } else if (tipoActividad === "ocurrencia") {

            notificarError(
                "La edición individual de ocurrencias estará disponible en la siguiente etapa."
            );

        }

        return;
    }

    // * Eliminar actividad
    const botonEliminar = event.target.closest(".boton-rojo");

    if (botonEliminar) {

        const actividadId = Number(botonEliminar.dataset.id);
        const tipoActividad = botonEliminar.dataset.tipo;

        if (tipoActividad === "tarea") {

            const confirmacion = await confirmarAccion(
                "¿Eliminar tarea?",
                "Esta acción no se puede deshacer."
            );

            if (!confirmacion.isConfirmed) return;

            const eliminada = gestor.eliminarTarea(actividadId);

            if (!eliminada) {
                notificarError("No fue posible eliminar la tarea.");
                return;
            }

            notificarExito("Tarea eliminada correctamente.");
            huboCambio = true;

        } else if (tipoActividad === "ocurrencia") {

            const confirmacion = await confirmarAccion(
                "¿Eliminar ocurrencia?",
                "Esta acción eliminará únicamente esta fecha de tu serie recurrente."
            );

            if (!confirmacion.isConfirmed) return;

            const eliminada = gestorOcurrencias.eliminarOcurrencia(
                actividadId
            );

            if (!eliminada) {
                notificarError("No fue posible eliminar la ocurrencia.");
                return;
            }

            notificarExito("Ocurrencia eliminada correctamente.");
            huboCambio = true;

        }

    }

    if (huboCambio) {
        actualizarVistasActividades();
    }

});

// * Evento para cambiar modos claro u oscuro
botonTema.addEventListener("click", () => {

    document.body.classList.toggle("modo-oscuro");

    const modoOscuro = document.body.classList.contains("modo-oscuro");

    iconoTema.textContent = modoOscuro
        ? "light_mode"
        : "brightness_4";

});

// * Evento para buscar tareas mientras se escribe
buscadorTareas.addEventListener("input", () => {

    const termino = buscadorTareas.value.trim();

    resultadosBusqueda.innerHTML = "";

    indiceActivo = -1;
    tareasSugeridas = [];

    // * Si el campo está vacío, cerrar sugerencias
    if (!termino) {
        cerrarResultados();
        return;
    }

    // * Buscar coincidencias
    tareasSugeridas = gestor.buscarTareas(termino).slice(0, 5);

    // * Mostrar mensaje si no hay coincidencias
    if (tareasSugeridas.length === 0) {

        const mensaje = document.createElement("div");

        mensaje.classList.add("resultado-vacio");
        mensaje.textContent = "No se encontraron tareas";

        resultadosBusqueda.appendChild(mensaje);

        resultadosBusqueda.classList.add("mostrar");
        buscadorTareas.setAttribute("aria-expanded", "true");

        return;
    }

    // * Crear las sugerencias
    tareasSugeridas.forEach(tarea => {

        const opcion = document.createElement("button");

        opcion.type = "button";
        opcion.classList.add("resultado-item");

        opcion.dataset.id = tarea.id;
        opcion.id = `sugerencia-${tarea.id}`;

        opcion.setAttribute("role", "option");
        opcion.setAttribute("aria-selected", "false");

        // * Mostrar título
        const titulo = document.createElement("span");
        titulo.classList.add("resultado-titulo");
        titulo.textContent = tarea.titulo;

        // * Mostrar información complementaria
        const detalle = document.createElement("small");
        detalle.classList.add("resultado-detalle");

        const estado = tarea.estado === "completada"
            ? "Completada"
            : tarea.estaVencida()
                ? "Vencida"
                : "Pendiente";

        detalle.textContent =
            `${tarea.categoria} · ${estado}`;

        opcion.append(titulo, detalle);

        resultadosBusqueda.appendChild(opcion);

    });

    resultadosBusqueda.classList.add("mostrar");
    buscadorTareas.setAttribute("aria-expanded", "true");

});

// * Navegación con teclado
buscadorTareas.addEventListener("keydown", (e) => {

    const opciones = resultadosBusqueda.querySelectorAll(".resultado-item");

    // * Si no hay sugerencias, no navegar
    if (!resultadosBusqueda.classList.contains("mostrar") ||
        opciones.length === 0) {

        if (e.key === "Escape") {
            cerrarResultados();
        }

        return;
    }

    switch (e.key) {

        // * Siguiente sugerencia
        case "ArrowDown":

            e.preventDefault();

            indiceActivo++;

            if (indiceActivo >= opciones.length) {
                indiceActivo = 0;
            }

            actualizarSugerenciaActiva();

            break;

        // * Sugerencia anterior
        case "ArrowUp":

            e.preventDefault();

            indiceActivo--;

            if (indiceActivo < 0) {
                indiceActivo = opciones.length - 1;
            }

            actualizarSugerenciaActiva();

            break;

        // * Seleccionar sugerencia
        case "Enter":

            if (indiceActivo >= 0) {

                e.preventDefault();

                const tareaSeleccionada = tareasSugeridas[indiceActivo];

                seleccionarTarea(tareaSeleccionada.id);

            }

            break;

        // * Cerrar sugerencias
        case "Escape":

            cerrarResultados();

            break;

    }

});

// * Evento para seleccionar una sugerencia
resultadosBusqueda.addEventListener("click", (e) => {

    const resultado = e.target.closest(".resultado-item");

    if (!resultado) return;

    seleccionarTarea(resultado.dataset.id);

});

// * Cerrar sugerencias al hacer clic fuera
document.addEventListener("click", (e) => {

    if (!e.target.closest(".buscador-tareas")) {
        cerrarResultados();
    }

});

obtenerFraseDelDia();

// * Mostrar vista inicial
navegar();