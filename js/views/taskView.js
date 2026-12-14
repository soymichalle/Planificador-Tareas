// * Importar las clases de gestión
import { taskManager } from "../clases/taskManager.js";
import { trackerManager } from "../clases/trackerManager.js";
import { occurrenceManager } from "../clases/occurrenceManager.js";

// * Instanciar los gestores compartidos
export const gestor = new taskManager();
export const gestorTrackers = new trackerManager();
export const gestorOcurrencias = new occurrenceManager();

// * Datos de prueba
if (!localStorage.getItem("planificador_tareas")) {

    gestor.agregarTarea({
        titulo: "Revision de cumplimiento de incapacidad",
        descripcion: "Revisar incapacidad de la semana",
        categoria: "Estudio",
        fecha: "2026-12-10",
        estado: "vencida"
    });

    gestor.agregarTarea({
        titulo: "Redactar informe de proyecto",
        descripcion: "Revisar avances y conclusiones",
        categoria: "Personal",
        fecha: "2026-12-14",
        estado: "pendiente"
    });

};

// * Renderizar cards en vista tareas
export function renderizarTareas(tareasAMostrar = obtenerActividadesUnificadas()) {

    const contenedor = document.getElementById("contenedor-tareas");

    if (!contenedor) return;

    const tareas = tareasAMostrar;

    // * No existen tareas
    if (tareas.length === 0) {
        contenedor.innerHTML = `
            <div class="text-center py-5">
                <div class="card contenedor h-100">
                    <div class="card-body">
                        <h5>¡No tienes tareas pendientes!</h5>
                        <p>¡Qué juicioso! ¿Creamos una nueva para empezar?</p>
                        <button type="button" class="btn boton-rosa" data-bs-toggle="modal" data-bs-target="#modalNuevaTarea">
                            <span class="material-symbols-outlined">add_circle</span>
                            Añadir nueva tarea
                        </button>
                    </div>
                </div>
            </div>
        `;
        return;
    }

    contenedor.innerHTML = tareas.map(tarea => {

        // * Determinar si la actividad está vencida
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        const fechaActividad = new Date(`${tarea.fechaEfectiva}T00:00:00`);

        const estaVencida =
            tarea.estado !== "completada" &&
            fechaActividad < hoy;

        const estado = tarea.estado === "completada"
            ? "Completada"
            : estaVencida
                ? "Vencida"
                : "Pendiente";

        const colorEstado = tarea.estado == "completada"
            ? "success"
            : estaVencida
                ? "danger"
                : "warning";

        const textoBoton = tarea.estado === "completada"
            ? "Desmarcar"
            : "Completar";

        return `
            <div class="col py-3">
                <div class="card contenedor h-100 ${estado}">
                    <div class="card-body">
                        
                    <div class="col-12 py-2">
                        <span class="badge rounded-pill text-bg-${colorEstado}">${estado}</span>
                    </div>

                        <button type="button" class="btn boton-rosa boton-completar" data-id="${tarea.id}" data-tipo="${tarea.tipoActividad}">${textoBoton}</button>
                        <button type="button" class="btn boton-beige boton-editar" data-id="${tarea.id}" data-tipo="${tarea.tipoActividad}">Editar</button>
                        <button type="button" class="btn boton-rojo" data-id="${tarea.id}" data-tipo="${tarea.tipoActividad}">Eliminar</button>

                        <h5 class="card-title mt-3 ${tarea.estado === "completada" ? "texto-completada" : ""}">
                            ${tarea.titulo}
                        </h5>

                        <p class="card-text">
                            ${tarea.descripcion}
                        </p>

                        <p>Fecha: ${tarea.fecha}</p>
                        <p>Categoría: ${tarea.categoria}</p>

                    </div>
                </div>
            </div>
        `;

    }).join("");

}

// * Renderizar resumen de tareas en inicio
export function renderizarResumenTareas() {

    const contenedorResumen = document.getElementById("resumen-tareas");

    if (!contenedorResumen) return;

    // * Se pbtiene tareas pendientes y vencidas
    const actividades = obtenerActividadesUnificadas()
        .filter(a => a.estado !== "completada")
        .sort((a, b) => a.fechaEfectiva.localeCompare(b.fechaEfectiva))
        .slice(0, 3);

    //*No hay tareas pendientes
    if (!actividades.length) {
        contenedorResumen.innerHTML = `
            <div class="col-12 text-center py-4">
                <h5>¡Todo al día! 🎉</h5>
                <p>No tienes actividades pendientes.</p>
            </div>`;
        return;
    }

    const hoy = obtenerFechaLocal(new Date());

    contenedorResumen.innerHTML = actividades.map(a => {
        const vencida = a.fechaEfectiva < hoy;

        return `
            <div class="col-12">
                <div class="card contenedor">
                    <div class="card-body">
                        <span class="badge text-bg-${vencida ? "danger" : "warning"}">
                            ${vencida ? "Vencida" : "Pendiente"}
                        </span>
                        <h5 class="card-title mt-2">${a.titulo}</h5>
                        <p>${a.descripcion ?? ""}</p>
                        <small>Fecha: ${a.fechaEfectiva}</small>
                    </div>
                </div>
            </div>`;
    }).join("");

}

// * Renderizar fecha y avance diario
export function renderizarAvanceDiario() {

    // * Obtener elementos del DOM
    const fechaHoy = document.getElementById("fecha-hoy");
    const diaSemana = document.getElementById("dia-semana");

    const porcentajeAvance = document.getElementById("porcentaje-avance");
    const circuloAvance = document.getElementById("circulo-avance");
    const resumenAvance = document.getElementById("resumen-avance");

    if (!fechaHoy || !diaSemana || !porcentajeAvance || !circuloAvance || !resumenAvance) return;

    // * Obtener fecha actual
    const hoy = new Date();
    const fechaActual = obtenerFechaLocal(hoy);

    fechaHoy.textContent = hoy.getDate() + " " +
        hoy.toLocaleDateString("es-CO", { month: "short" })
            .replace(".", "").toUpperCase();

    diaSemana.textContent = "- " +
        hoy.toLocaleDateString("es-CO", { weekday: "long" }) + " -";

    const actividadesHoy = obtenerActividadesUnificadas()
        .filter(a => a.fechaEfectiva === fechaActual);

    const completadas = actividadesHoy.filter(
        a => a.estado === "completada"
    ).length;

    const total = actividadesHoy.length;

    const porcentaje = total
        ? Math.round(completadas / total * 100)
        : 0;

    porcentajeAvance.textContent = `${porcentaje}%`;
    circuloAvance.style.setProperty("--porcentaje", `${porcentaje}%`);
    circuloAvance.setAttribute("aria-valuenow", porcentaje);

    // * Mostrar resumen
    resumenAvance.textContent =
        `${completadas} de ${total} actividades completadas`;
}

// * Renderizar estadísticas generales de tareas
export function renderizarEstadisticas() {

    // * Obtener los elementos del HTML
    const totalCompletadas = document.getElementById("total-completadas");
    const totalPendientes = document.getElementById("total-pendientes");
    const totalVencidas = document.getElementById("total-vencidas");

    if (!totalCompletadas || !totalPendientes || !totalVencidas) return;

    const hoy = obtenerFechaLocal(new Date());

    // * Obtener las tareas almacenadas
    const tareas = gestor.obtenerTareas();

    const ocurrencias = gestorOcurrencias.obtenerOcurrencias()
        .filter(o => o.estado !== "omitida")
        .filter(o => gestorTrackers.obtenerTrackerPorId(o.trackerId));

    const actividades = [
        ...tareas.map(t => ({
            fecha: t.fecha,
            estado: t.estado
        })),
        ...ocurrencias.map(o => ({
            fecha: o.obtenerFechaEfectiva(),
            estado: o.estado
        }))
    ];

    // * Calcular cantidades
    const completadas = actividades.filter(
        a => a.estado === "completada"
    ).length;

    const vencidas = actividades.filter(
        a => a.estado !== "completada" && a.fecha < hoy
    ).length;

    const pendientes = actividades.filter(
        a => a.estado !== "completada" && a.fecha >= hoy
    ).length;


    // * Actualizar el DOM
    totalCompletadas.textContent = completadas;
    totalPendientes.textContent = pendientes;
    totalVencidas.textContent = vencidas;

}

// * Obtener tareas y ocurrencias en una sola colección
export function obtenerActividadesUnificadas() {

    // * Generar las ocurrencias del mes actual antes de consultar
    sincronizarOcurrenciasMes();

    const tareas = gestor.obtenerTareas();
    const ocurrencias = gestorOcurrencias.obtenerOcurrencias();

    // * Obtener límites del mes actual
    const hoy = new Date();

    const primerDiaMes = obtenerFechaLocal(
        new Date(hoy.getFullYear(), hoy.getMonth(), 1)
    );

    const ultimoDiaMes = obtenerFechaLocal(
        new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)
    );

    // * Normalizar tareas únicas
    const tareasNormalizadas = tareas.map(tarea => ({
        ...tarea,
        tipoActividad: "tarea",
        fechaEfectiva: tarea.fecha
    }));

    // * Normalizar ocurrencias
    const ocurrenciasNormalizadas = ocurrencias
        .filter(ocurrencia => {

            // * Ignorar ocurrencias eliminadas manualmente
            if (ocurrencia.estado === "omitida") return false;

            // * Recuperar el tracker correspondiente
            const tracker = gestorTrackers.obtenerTrackerPorId(
                ocurrencia.trackerId
            );

            // * Ignorar ocurrencias sin tracker asociado
            if (!tracker) return false;

            const fechaEfectiva = ocurrencia.obtenerFechaEfectiva();

            // * Incluir todas las ocurrencias del mes actual
            const perteneceMesActual =
                fechaEfectiva >= primerDiaMes &&
                fechaEfectiva <= ultimoDiaMes;

            // * Conservar ocurrencias anteriores que sigan pendientes
            const pendienteAnterior =
                fechaEfectiva < primerDiaMes &&
                ocurrencia.estado === "pendiente";

            return perteneceMesActual || pendienteAnterior;
        })
        .map(ocurrencia => {

            const tracker = gestorTrackers.obtenerTrackerPorId(
                ocurrencia.trackerId
            );

            const fechaEfectiva = ocurrencia.obtenerFechaEfectiva();

            return {
                id: ocurrencia.id,
                ocurrenciaId: ocurrencia.id,
                trackerId: ocurrencia.trackerId,

                tipoActividad: "ocurrencia",

                titulo: tracker.titulo,
                descripcion: tracker.descripcion,
                categoria: tracker.categoria,

                fecha: fechaEfectiva,
                fechaEfectiva,

                estado: ocurrencia.estado,

                // * Conservar la información original
                fechaProgramada: ocurrencia.fechaProgramada,
                fechaReprogramada: ocurrencia.fechaReprogramada,
                fechaCumplimiento: ocurrencia.fechaCumplimiento
            };
        });

    // * Unificar ambas colecciones
    const actividades = [
        ...tareasNormalizadas,
        ...ocurrenciasNormalizadas
    ];

    // * Ordenar por fecha efectiva
    return actividades.sort((a, b) =>
        a.fechaEfectiva.localeCompare(b.fechaEfectiva)
    );
}

// * Obtener fecha local en formato YYYY-MM-DD
function obtenerFechaLocal(fecha) {

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}

// * Sincronizar ocurrencias de un mes
export function sincronizarOcurrenciasMes(fecha = new Date()) {

    const anio = fecha.getFullYear();
    const mes = fecha.getMonth();

    const fechaDesde = obtenerFechaLocal(
        new Date(anio, mes, 1)
    );

    const fechaHasta = obtenerFechaLocal(
        new Date(anio, mes + 1, 0)
    );

    // * Recorrer los trackers existentes
    gestorTrackers.obtenerTrackers().forEach(tracker => {

        // * Sincronizar periodos de pausa
        gestorOcurrencias.sincronizarPausas(tracker);

        // * Generar ocurrencias únicamente para trackers activos
        if (tracker.estado === "activo") {

            gestorOcurrencias.generarOcurrencias(
                tracker,
                fechaDesde,
                fechaHasta
            );

        }

    });
}

// * Función para actualizar todas las vistas relacionadas con actividades
export function actualizarVistasActividades() {

    // * Actualizar vista de tareas
    renderizarTareas();

    // * Actualizar resumen de inicio
    renderizarResumenTareas();

    // * Actualizar estadísticas
    renderizarEstadisticas();

    // * Actualizar avance diario
    renderizarAvanceDiario();

    // * Notificar a los demás módulos
    document.dispatchEvent(
        new CustomEvent("actividades:actualizadas")
    );

}

// * Primera renderización
actualizarVistasActividades();