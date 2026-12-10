// * Se importan las clases y módulos necesarios
import { notificarExito, notificarError } from "./alertas.js";
import { gestor, renderizarTareas, renderizarResumenTareas, renderizarEstadisticas, renderizarAvanceDiario } from "./views/taskView.js";

// * Se obtiene el formulario y el modal
const formulario = document.querySelector("#formulario-tarea");
const modalElemento = document.querySelector("#modalNuevaTarea");
const fechaInput = document.getElementById("fecha-tarea");

// * Variable para identificar si estamos editando
let tareaEnEdicion = null;

// * Función para validar los campos del formulario
function validFormFieldInput(data) {

    const fechaSeleccionada = fechaInput.value;
    const fechaActual = obtenerFechaActual();

    if (!data.titulo.trim()) {
        return notificarError("Oh-uh! Parece que no has digitado el titulo. Por favor, verifica");
    }

    if (!data.fecha) {
        return notificarError("Oh-uh! Parece que no has digitado la fecha. Por favor, verifica");
    }

    const tareaOriginal = tareaEnEdicion !== null
        ? gestor.obtenerTareaPorId(tareaEnEdicion)
        : null;

    const conservaFechaAnterior = tareaOriginal &&
        data.fecha === tareaOriginal.fecha;

    if (fechaSeleccionada < fechaActual && !conservaFechaAnterior) {
        notificarError("Oh-uh! La fecha no puede ser anterior al día de hoy. Por favor, verifica");
        return;
    }

    if (!data.categoria) {
        return notificarError("Oh-uh! Parece que no has seleccionado una categoria. Por favor, verifica");
    }

    return true;

}

// * Cargar información de una tarea para editar
export function prepararEdicion(tareaId) {

    const tarea = gestor.obtenerTareaPorId(Number(tareaId));

    if (!tarea) {
        return;
    }

    tareaEnEdicion = tarea.id;

    document.querySelector("#titulo-tarea").value = tarea.titulo;
    document.querySelector("#descripcion-tarea").value = tarea.descripcion;
    document.querySelector("#categoria-tarea").value = tarea.categoria;
    document.querySelector("#fecha-tarea").value = tarea.fecha;

    document.querySelector("#tituloModalTarea").textContent = "Editar tarea";

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.querySelector("#modalNuevaTarea")
    );

    modal.show();
}

// * Obtener fecha actual en formato YYYY-MM-DD
function obtenerFechaActual() {
    const hoy = new Date();

    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}

// * EVENTOS

// * Se agrega un evento al formulario para capturar los datos y validarlos
formulario.addEventListener("submit", (evento) => {

    evento.preventDefault();

    // * Se capturan los datos
    const datosTarea = {
        titulo: document.querySelector("#titulo-tarea").value,
        descripcion: document.querySelector("#descripcion-tarea").value,
        categoria: document.querySelector("#categoria-tarea").value,
        fecha: document.querySelector("#fecha-tarea").value,
        estado: "pendiente",
    };

    if (!validFormFieldInput(datosTarea)) return;

    // * Crear o editar tarea
    if (tareaEnEdicion !== null) {

        const actualizacionExitosa = gestor.editarTarea(
            tareaEnEdicion,
            datosTarea
        );

        if (!actualizacionExitosa) {
            notificarError("No se encontró la tarea que deseas editar.");
            return;
        }

        notificarExito("Tarea actualizada correctamente");

    } else {

        gestor.agregarTarea(datosTarea);

        notificarExito("Tarea creada correctamente");

    }

    // * Actualizar las tarjetas
    renderizarTareas();
    renderizarResumenTareas();
    renderizarEstadisticas();
    renderizarAvanceDiario();

    // * Cerrar modal después de guardar correctamente
    bootstrap.Modal.getOrCreateInstance(
        document.querySelector("#modalNuevaTarea")
    ).hide();

});

// * Limpiar formulario cuando se cierre el modal
modalElemento.addEventListener("hidden.bs.modal", () => {

    formulario.reset();

    tareaEnEdicion = null;

    document.querySelector("#tituloModalTarea").textContent =
        "Nueva tarea";

});

// * Impedir seleccionar fechas anteriores a hoy
fechaInput.min = obtenerFechaActual();