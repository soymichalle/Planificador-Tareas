// * Se importan las clases y módulos necesarios
import { notificarExito, notificarError } from "./alertas.js";
import { gestor, gestorTrackers, actualizarVistasActividades } from "./views/taskView.js";

// * Se obtiene el selector y las secciones del formulario
const tipoActividad = document.querySelector("#tipo-actividad");
const opcionesTipoActividad = document.querySelectorAll(
    'input[name="tipoActividad"]'
);

const camposTarea = document.querySelector("#campos-tarea");
const camposTracker = document.querySelector("#campos-tracker");

const frecuenciaTracker = document.querySelector("#frecuencia-tracker");
const diasSemanaTracker = document.querySelector("#dias-semana-tracker");
const diaMesTracker = document.querySelector("#dia-mes-tracker");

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

// * Obtener el día siguiente a la fecha más reciente
function obtenerFechaMinimaFin(fechaInicio) {

    const hoy = obtenerFechaActual();

    // * Tomar la fecha más reciente entre hoy y el inicio
    const fechaBase = fechaInicio > hoy ? fechaInicio : hoy;

    const fechaMinima = new Date(`${fechaBase}T00:00:00`);

    // * Sumar un día para exigir que sea posterior
    fechaMinima.setDate(fechaMinima.getDate() + 1);

    const anio = fechaMinima.getFullYear();
    const mes = String(fechaMinima.getMonth() + 1).padStart(2, "0");
    const dia = String(fechaMinima.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}

// * Mostrar los campos según el tipo de actividad
function actualizarCamposTipoActividad() {

    const opcionSeleccionada = document.querySelector(
        'input[name="tipoActividad"]:checked');

    const esTracker = opcionSeleccionada?.value === "tracker";

    // * Sincronizar el campo oculto
    tipoActividad.value = esTracker ? "tracker" : "tarea";

    // * Los datos generales siempre permanecen visibles
    camposTarea.classList.remove("d-none");

    // * Mostrar u ocultar la configuración de recurrencia
    camposTracker.classList.toggle("d-none", !esTracker);

    // * Habilitar o deshabilitar los campos de recurrencia
    camposTracker.querySelectorAll("input, select").forEach(campo => {
        campo.disabled = !esTracker;
    });

    // * Configurar los campos según el tipo seleccionado
    document.querySelector("#fecha-tarea").required = true;

    frecuenciaTracker.required = esTracker;
    document.querySelector("#intervalo-tracker").required = esTracker;

    // * Actualizar los campos específicos de recurrencia
    actualizarCamposRecurrencia();
}

// * Mostrar días o día del mes según la frecuencia
function actualizarCamposRecurrencia() {

    const frecuencia = frecuenciaTracker.value;

    const esSemanal = frecuencia === "semanal";
    const esMensual = frecuencia === "mensual";

    // * Configuración semanal
    diasSemanaTracker.classList.toggle("d-none", !esSemanal);

    // * Configuración mensual
    diaMesTracker.classList.toggle("d-none", !esMensual);

    // * Habilitar o deshabilitar campos específicos
    diasSemanaTracker.querySelectorAll("input").forEach(campo => {
        campo.disabled = !esSemanal;
    });

    document.querySelector("#dia-mes").disabled = !esMensual;
    document.querySelector("#dia-mes").required = esMensual;
}

// * EVENTOS

// * Cambiar entre actividad única y recurrente
opcionesTipoActividad.forEach(opcion => {
    opcion.addEventListener("change", actualizarCamposTipoActividad);
});

// * Cambiar campos según la frecuencia seleccionada
frecuenciaTracker.addEventListener(
    "change",
    actualizarCamposRecurrencia
);

// * Evitar que la fecha final sea anterior al inicio
fechaInput.addEventListener("change", () => {

    document.querySelector("#fecha-fin-tracker").min =
        obtenerFechaMinimaFin(fechaInput.value);

});

// * Se agrega un evento al formulario para capturar los datos y validarlos
formulario.addEventListener("submit", (evento) => {

    evento.preventDefault();

    let actividadGuardada = false;

    const titulo = document.querySelector("#titulo-tarea").value.trim();
    const descripcion = document.querySelector("#descripcion-tarea").value;
    const categoria = document.querySelector("#categoria-tarea").value;

    // * Validaciones comunes
    if (!titulo) {
        return notificarError("Debes ingresar el nombre de la actividad.");
    }

    if (!categoria) {
        return notificarError("Debes seleccionar una categoría.");
    }

    // * CREAR TRACKER
    if (tipoActividad.value === "tracker") {

        if (tareaEnEdicion !== null) {
            return notificarError(
                "La edición de trackers estará disponible en una siguiente etapa."
            );
        }

        const fechaInicio = fechaInput.value;
        const fechaFin = document.querySelector("#fecha-fin-tracker").value;
        const frecuencia = frecuenciaTracker.value;
        const intervalo = Number(
            document.querySelector("#intervalo-tracker").value
        );

        if (!fechaInicio) {
            return notificarError("Debes seleccionar una fecha de inicio.");
        }

        if (fechaInicio < obtenerFechaActual()) {
            return notificarError("La fecha de inicio no puede ser anterior a hoy.");
        }

        if (fechaFin && (
            fechaFin <= fechaInicio ||
            fechaFin <= obtenerFechaActual()
        )) {
            return notificarError(
                "La fecha de finalización debe ser posterior a hoy y a la fecha de inicio."
            );
        }

        if (!frecuencia) {
            return notificarError("Debes seleccionar una frecuencia.");
        }

        if (!Number.isInteger(intervalo) || intervalo < 1) {
            return notificarError("El intervalo debe ser un número entero mayor que cero.");
        }

        // * Configurar recurrencia
        const recurrencia = {
            frecuencia,
            intervalo
        };

        // * Configuración semanal
        if (frecuencia === "semanal") {

            const diasSemana = Array.from(
                formulario.querySelectorAll(
                    'input[name="diasSemana"]:checked'
                )
            ).map(input => Number(input.value));

            if (diasSemana.length === 0) {
                return notificarError(
                    "Selecciona al menos un día de la semana."
                );
            }

            recurrencia.diasSemana = diasSemana;
        }

        // * Configuración mensual
        if (frecuencia === "mensual") {

            const diaMes = Number(
                document.querySelector("#dia-mes").value
            );

            if (!Number.isInteger(diaMes) || diaMes < 1 || diaMes > 31) {
                return notificarError(
                    "Selecciona un día del mes entre 1 y 31."
                );
            }

            recurrencia.diaMes = diaMes;
        }

        const datosTracker = {
            titulo,
            descripcion,
            categoria,
            fechaInicio,
            fechaFin: fechaFin || null,
            recurrencia
        };

        const nuevoTracker = gestorTrackers.agregarTracker(datosTracker);

        if (!nuevoTracker) {
            notificarError("No fue posible crear la actividad recurrente.");
            return;
        }

        actividadGuardada = true;

        notificarExito("Actividad recurrente creada correctamente.");

    } else {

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

            actividadGuardada = true;

        } else {

            const nuevaTarea = gestor.agregarTarea(datosTarea);

            if (!nuevaTarea) {
                notificarError("No fue posible crear la tarea.");
                return;
            }

            actividadGuardada = true;

            notificarExito("Tarea creada correctamente");

        }

    }

    // * Actualizar todas las vistas después de guardar correctamente
    if (actividadGuardada) {
        actualizarVistasActividades();
    }

    // * Cerrar modal después de guardar correctamente
    bootstrap.Modal.getOrCreateInstance(
        document.querySelector("#modalNuevaTarea")
    ).hide();

});

// * Limpiar formulario cuando se cierre el modal
modalElemento.addEventListener("hidden.bs.modal", () => {

    formulario.reset();

    tipoActividad.value = "tarea";

    actualizarCamposTipoActividad();

    document.querySelector("#fecha-fin-tracker").min =
        document.querySelector("#fecha-inicio-tracker").value;

    tareaEnEdicion = null;

    document.querySelector("#tituloModalTarea").textContent =
        "Nueva tarea";

});

// * Impedir seleccionar fechas anteriores a hoy
fechaInput.min = obtenerFechaActual();

// * Configurar fecha mínima de finalización
document.querySelector("#fecha-fin-tracker").min = obtenerFechaMinimaFin(fechaInput.value);

// * Inicializar el formulario según el tipo seleccionado
actualizarCamposTipoActividad();