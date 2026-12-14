// * Se importan los gestores necesarios
import { gestor, gestorTrackers, gestorOcurrencias, renderizarTareas, renderizarResumenTareas, renderizarEstadisticas, renderizarAvanceDiario } from "./taskView.js";

// * Variables del calendario
let fechaCalendario = new Date();
let fechaSeleccionada = obtenerFechaLocal(new Date());

// * Obtener fecha local
function obtenerFechaLocal(fecha) {

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}

// * Escapar texto para evitar insertar HTML del usuario
function escaparHTML(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

// * Formatear una fecha para mostrarla
function formatearFecha(fecha) {

    const fechaLocal = new Date(`${fecha}T00:00:00`);

    return fechaLocal.toLocaleDateString("es-CO", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

// * Generar ocurrencias del mes consultado
function prepararOcurrenciasMes(fecha) {

    const anio = fecha.getFullYear();
    const mes = fecha.getMonth();

    const fechaDesde = obtenerFechaLocal(
        new Date(anio, mes, 1)
    );

    const fechaHasta = obtenerFechaLocal(
        new Date(anio, mes + 1, 0)
    );

    // * Revisar las pausas de todos los trackers
    gestorTrackers.obtenerTrackers().forEach(tracker => {

        gestorOcurrencias.sincronizarPausas(tracker);

        if (tracker.estado === "activo") {

            gestorOcurrencias.generarOcurrencias(
                tracker,
                fechaDesde,
                fechaHasta
            );
        }

    });
}

// * Obtener actividades de una fecha
function obtenerActividades(fecha) {

    const tareas = gestor.obtenerTareas().filter(
        tarea => tarea.fecha === fecha
    );

    const ocurrencias = gestorOcurrencias.obtenerOcurrenciasPorRango(
        fecha,
        fecha
    );

    return { tareas, ocurrencias };
}

// * Generar indicadores de actividades
function generarIndicadores(actividades) {

    const { tareas, ocurrencias } = actividades;

    const indicadores = [];

    tareas.slice(0, 3).forEach(tarea => {

        indicadores.push(`
            <span
                class="indicador-dia indicador-tarea ${tarea.estado === "completada" ? "completada" : ""}"
                title="Tarea: ${escaparHTML(tarea.titulo)}">
            </span>
        `);

    });

    ocurrencias.slice(0, 3).forEach(item => {

        indicadores.push(`
            <span
                class="indicador-dia indicador-tracker ${item.estado}"
                title="Actividad recurrente">
            </span>
        `);

    });

    const total = tareas.length + ocurrencias.length;
    const adicionales = total - indicadores.length;

    return `
        <div class="indicadores-calendario">
            ${indicadores.join("")}
            ${adicionales > 0 ? `<small>+${adicionales}</small>` : ""}
        </div>
    `;
}

// * Generar calendario
function generarCalendario(contenedor, titulo, fecha) {

    if (!contenedor || !titulo) return;

    const anio = fecha.getFullYear();
    const mes = fecha.getMonth();

    const hoy = obtenerFechaLocal(new Date());

    const primerDia = new Date(anio, mes, 1);
    const ultimoDia = new Date(anio, mes + 1, 0).getDate();

    const espacios = (primerDia.getDay() + 6) % 7;

    titulo.textContent = fecha.toLocaleDateString("es-CO", {
        month: "long",
        year: "numeric"
    });

    const contenido = [];

    const diasSemana = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];

    diasSemana.forEach(dia => {

        contenido.push(`
            <div class="dia-semana">${dia}</div>
        `);

    });

    for (let i = 0; i < espacios; i++) {

        contenido.push(`
            <div class="dia-vacio"></div>
        `);

    }

    for (let dia = 1; dia <= ultimoDia; dia++) {

        const fechaDia = obtenerFechaLocal(
            new Date(anio, mes, dia)
        );

        const actividades = obtenerActividades(fechaDia);

        const esHoy = fechaDia === hoy;
        const seleccionado = fechaDia === fechaSeleccionada;

        const tieneActividades =
            actividades.tareas.length > 0 ||
            actividades.ocurrencias.length > 0;

        contenido.push(`
            <button
                type="button"
                class="dia
                    ${esHoy ? "dia-actual" : ""}
                    ${seleccionado ? "dia-seleccionado" : ""}
                    ${tieneActividades ? "dia-con-actividades" : ""}"
                data-fecha="${fechaDia}"
                aria-pressed="${seleccionado}"
                aria-label="${fechaDia}, ${actividades.tareas.length} tareas y ${actividades.ocurrencias.length} ocurrencias">

                <span class="numero-dia">${dia}</span>

                ${generarIndicadores(actividades)}

            </button>
        `);

    }

    contenedor.innerHTML = contenido.join("");
}

// * Mostrar detalle de las actividades del día
function renderizarDetalleDia(fecha) {

    const contenedor = document.getElementById("detalle-dia");

    if (!contenedor) return;

    const { tareas, ocurrencias } = obtenerActividades(fecha);

    const trackerDeOcurrencia = id =>
        gestorTrackers.obtenerTrackerPorId(id);

    let contenido = `
        <div class="detalle-dia-encabezado p-2">
            <div>
                <h1>Actividades del día</h1>
                <p class="form-label">${escaparHTML(formatearFecha(fecha))}</p>
                <span class="badge rounded-pill text-bg-danger">
                ${tareas.length + ocurrencias.length} actividades
                </span>
            </div>
        </div>
    `;

    if (tareas.length === 0 && ocurrencias.length === 0) {

        contenido += `
            <div class="text-center py-4">
                <span class="material-symbols-outlined icono-vacio">
                    event_available
                </span>
                <h5>Un día tranquilo ♡</h5>
                <p>No tienes actividades programadas para esta fecha.</p>
            </div>
        `;

        contenedor.innerHTML = contenido;
        return;
    }

    // * Mostrar tareas individuales
    if (tareas.length > 0) {

        contenido += `
            <h3 class="p-2">Tareas individuales</h3>
            <div class="lista-actividades">
        `;

        tareas.forEach(tarea => {

            const estado = tarea.estado === "completada"
                ? "Completada"
                : tarea.estaVencida()
                    ? "Vencida"
                    : "Pendiente";

            const claseEstado = tarea.estado === "completada"
                ? "success"
                : tarea.estaVencida()
                    ? "danger"
                    : "warning";

            const boton = tarea.estado === "completada"
                ? "Deshacer"
                : "Completar";

            contenido += `
                <article class="actividad-calendario">

                    <div class="actividad-calendario-info">

                        <span class="badge text-bg-${claseEstado}">
                            ${estado}
                        </span>

                        <h4 class="form-label">${escaparHTML(tarea.titulo)}</h4>

                        <p class="form-label">${escaparHTML(tarea.descripcion)}</p>

                        <small class="form-label">
                            ${escaparHTML(tarea.categoria)}
                        </small>

                    </div>

                    <div class="actividad-calendario-acciones">

                        <button
                            type="button"
                            class="btn boton-rosa"
                            data-accion="completar-tarea"
                            data-id="${tarea.id}">
                            ${boton}
                        </button>

                    </div>

                </article>
            `;

        });

        contenido += `</div>`;
    }

    // * Mostrar ocurrencias de trackers
    if (ocurrencias.length > 0) {

        contenido += `
            <div class="lista-actividades">
        `;

        ocurrencias.forEach(item => {

            const tracker = trackerDeOcurrencia(item.trackerId);

            const titulo = tracker
                ? tracker.titulo
                : "Tracker no disponible";

            const estado = {
                pendiente: "Pendiente",
                completada: "Completada",
                suspendida: "Suspendida"
            }[item.estado] ?? item.estado;

            const claseEstado = {
                pendiente: "warning",
                completada: "success",
                suspendida: "secondary"
            }[item.estado] ?? "secondary";

            const fechaEfectiva = item.obtenerFechaEfectiva();

            contenido += `
                <article class="actividad-calendario">

                    <div class="actividad-calendario-info">

                        <span class="badge text-bg-${claseEstado}">
                            ${estado}
                        </span>

                        <h4>${escaparHTML(titulo)}</h4>

                        <p>Actividad recurrente</p>

                    </div>

                    <div class="actividad-calendario-acciones">

                        ${item.estado === "pendiente"
                    ? `
                                    <button
                                        type="button"
                                        class="boton-rosa"
                                        data-accion="completar-ocurrencia"
                                        data-id="${item.id}">
                                        Completar
                                    </button>

                                    <div class="reprogramar-actividad">
                                        
                                        <button
                                            type="button"
                                            class="btn boton-beige"
                                            data-accion="mostrar-reprogramacion"
                                            data-id="${item.id}">
                                            Reprogramar
                                        </button>

                                        <div class="formulario-reprogramacion d-none"
                                            data-formulario-reprogramacion="${item.id}">

                                            <label for="fecha-ocurrencia-${item.id}">
                                                Nueva fecha
                                            </label>

                                            <input
                                                type="date"
                                                class="form-control py-2"
                                                id="fecha-ocurrencia-${item.id}"
                                                data-fecha-ocurrencia="${item.id}"
                                                value="${fechaEfectiva}">

                                            <button
                                                type="button"
                                                class="btn boton-rosa py-2 mt-2"
                                                data-accion="reprogramar-ocurrencia"
                                                data-id="${item.id}">
                                                Guardar cambio
                                            </button>

                                            <button
                                                type="button"
                                                class="btn boton-rojo py-2 m-2"
                                                data-accion="cancelar-reprogramacion"
                                                data-id="${item.id}">
                                                Cancelar
                                            </button>
                                        </div>
                                    </div>
                                `
                    : ""
                }

                        ${item.estado === "completada"
                    ? `
                                    <button
                                        type="button"
                                        class="btn boton-beige"
                                        data-accion="deshacer-ocurrencia"
                                        data-id="${item.id}">
                                        Deshacer
                                    </button>
                                `
                    : ""
                }

                        ${item.estado === "suspendida"
                    ? `<small>Esta ocurrencia se conserva en el historial.</small>`
                    : ""
                }

                    </div>

                </article>
            `;

        });

        contenido += `</div>`;
    }

    contenido += `<p id="feedback-detalle" role="status"></p>`;

    contenedor.innerHTML = contenido;
}

// * Actualizar los dos calendarios y el detalle
export function actualizarVistaCalendario() {

    prepararOcurrenciasMes(fechaCalendario);

    generarCalendario(
        document.getElementById("calendario-mini"),
        document.getElementById("mes-actual-mini"),
        fechaCalendario
    );

    generarCalendario(
        document.getElementById("calendario-grid"),
        document.getElementById("mes-actual"),
        fechaCalendario
    );

    renderizarDetalleDia(fechaSeleccionada);
}

// * Seleccionar un día del calendario principal
document.getElementById("calendario-grid")
    ?.addEventListener("click", event => {

        const dia = event.target.closest("[data-fecha]");

        if (!dia) return;

        fechaSeleccionada = dia.dataset.fecha;

        actualizarVistaCalendario();

    });

// * Administrar actividades desde el detalle
document.getElementById("detalle-dia")
    ?.addEventListener("click", event => {

        const boton = event.target.closest("[data-accion]");

        if (!boton) return;

        const id = Number(boton.dataset.id);
        const accion = boton.dataset.accion;

        let resultado = false;

        switch (accion) {

            case "completar-tarea":

                resultado = gestor.completarTarea(id);

                if (resultado) {
                    renderizarTareas();
                    renderizarResumenTareas();
                    renderizarEstadisticas();
                    renderizarAvanceDiario();
                }

                break;

            case "completar-ocurrencia":

                resultado = gestorOcurrencias.completarOcurrencia(id);

                break;

            case "deshacer-ocurrencia":

                resultado = gestorOcurrencias.deshacerCumplimiento(id);

                break;

            case "reprogramar-ocurrencia": {

                const input = document.querySelector(
                    `[data-fecha-ocurrencia="${id}"]`
                );

                if (!input || !input.value) {
                    resultado = false;
                    break;
                }

                resultado = gestorOcurrencias.reprogramarOcurrencia(
                    id,
                    input.value
                );

                break;
            }

            case "mostrar-reprogramacion": {
                const formulario = document.querySelector(
                    `[data-formulario-reprogramacion="${id}"]`
                );

                formulario?.classList.remove("d-none");
                return;
            }

            case "cancelar-reprogramacion": {
                const formulario = document.querySelector(
                    `[data-formulario-reprogramacion="${id}"]`
                );

                formulario?.classList.add("d-none");
                return;
            }

        }

        if (!resultado) {

            const feedback = document.getElementById("feedback-detalle");

            if (feedback) {
                feedback.textContent =
                    "No fue posible realizar la acción. Verifica los datos e inténtalo nuevamente.";
            }

            return;
        }

        actualizarVistaCalendario();

    });

// * Navegación entre meses
function cambiarMes(cantidad) {

    fechaCalendario.setDate(1);
    fechaCalendario.setMonth(
        fechaCalendario.getMonth() + cantidad
    );

    // * Seleccionar el primer día del nuevo mes
    fechaSeleccionada = obtenerFechaLocal(
        new Date(
            fechaCalendario.getFullYear(),
            fechaCalendario.getMonth(),
            1
        )
    );

    actualizarVistaCalendario();
}

// * Botones de navegación
document.getElementById("mes-anterior-mini")
    ?.addEventListener("click", () => cambiarMes(-1));

document.getElementById("mes-siguiente-mini")
    ?.addEventListener("click", () => cambiarMes(1));

document.getElementById("mes-anterior")
    ?.addEventListener("click", () => cambiarMes(-1));

document.getElementById("mes-siguiente")
    ?.addEventListener("click", () => cambiarMes(1));

// * Escuchar cambios realizados desde otros módulos
document.addEventListener(
    "actividades:actualizadas",
    actualizarVistaCalendario
);

// * Primera renderización
actualizarVistaCalendario();