import { taskManager } from "../clases/taskManager.js";

// * Instanciamos nuestro gestor
export const gestor = new taskManager();

// * Datos de prueba
// * Datos iniciales de prueba
if (!localStorage.getItem("planificador_tareas")) {

    gestor.agregarTarea({
        titulo: "Estudiar JavaScript",
        descripcion: "Repasar eventos del DOM",
        categoria: "Estudio",
        fecha: "2026-11-06",
        frecuencia: "Diaria",
        estado: "completada" // para pruebas
    });

    gestor.agregarTarea({
        titulo: "Actualizar portafolio",
        descripcion: "Mejorar sección de contacto",
        categoria: "Personal",
        fecha: "2026-11-04",
        frecuencia: "Semanal"
    });

};

// * Renderizar cards en vista tareas
export function renderizarTareas(tareasAMostrar = gestor.obtenerTareas()) {

    const tareas = tareasAMostrar;
    const contenedor = document.getElementById("contenedor-tareas");

    if (gestor.tareas.length === 0) {
        contenedor.innerHTML = `
            <div class="text-center py-5">
                <div class="card contenedor h-100">
                    <div class="card-body">
                        <h5>¡No tienes tareas pendientes!</h5>
                        <p>¡Qué juicioso! ¿Creamos una nueva para empezar?</p>
                        <button type="button" class="boton-rosa" data-bs-toggle="modal" data-bs-target="#modalNuevaTarea">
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

        const estado = tarea.estado === "completada"
            ? "Completada"
            : tarea.estaVencida()
                ? "Vencida"
                : "Pendiente";

        const colorEstado = tarea.estado == "completada"
            ? "success"
            : tarea.estaVencida()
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

                        <button type="button" class="boton-rosa boton-completar" data-id="${tarea.id}">${textoBoton}</button>
                        <button type="button" class="boton-beige boton-editar" data-id="${tarea.id}">Editar</button>
                        <button type="button" class="boton-rojo" data-id="${tarea.id}">Eliminar</button>

                        <h5 class="card-title mt-3 ${tarea.estado === "completada" ? "texto-completada" : ""}">
                            ${tarea.titulo}
                        </h5>

                        <p class="card-text">
                            ${tarea.descripcion}
                        </p>

                        <p>Fecha: ${tarea.fecha}</p>
                        <p>Categoría: ${tarea.categoria}</p>
                        <p>Frecuencia: ${tarea.frecuencia}</p>

                    </div>
                </div>
            </div>
        `;

    }).join("");

}

// * Renderizar resumen de tareas en inicio
export function renderizarResumenTareas(frecuencia = "todas") {

    const contenedorResumen = document.getElementById("resumen-tareas");

    const tareasPendientes = gestor.obtenerTareas()
        .filter(tarea => frecuencia === "todas" || tarea.frecuencia === frecuencia)
        .filter(tarea => tarea.estado !== "completada")
        .slice(0, 3);

    if (tareasPendientes.length === 0) {

        contenedorResumen.innerHTML = `
            <div class="col-12 text-center py-4">
                <h5>¡Todo al día! 🎉</h5>
                <p>No tienes tareas pendientes. ¡Disfruta tu tranquilidad!</p>
            </div>
        `;

        return;
    }

    // * Mensaje cuando no hay coincidencias
    if (tareas.length === 0) {

        contenedor.innerHTML = `
        <div class="col-12 text-center py-5">
            <span class="material-symbols-outlined">
                search_off
            </span>

            <h5>No encontramos resultados</h5>

            <p>
                No hay tareas que coincidan con tu búsqueda.
            </p>
        </div>
    `;

        return;
    }

    contenedorResumen.innerHTML = tareasPendientes.map(tarea => {

        const vencida = tarea.estaVencida();

        const estado = vencida ? "Vencida" : "Pendiente";

        const colorEstado = vencida ? "danger" : "warning";

        return `
            <div class="col-12">
                <div class="card contenedor">
                    <div class="card-body">

                        <span class="badge text-bg-${colorEstado}">
                            ${estado}
                        </span>

                        <h5 class="card-title mt-2">
                            ${tarea.titulo}
                        </h5>

                        <p class="card-text">
                            ${tarea.descripcion}
                        </p>

                        <small>
                            Fecha: ${tarea.fecha} |
                            ${tarea.frecuencia}
                        </small>

                    </div>
                </div>
            </div>
        `;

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

    // * Obtener fecha actual
    const hoy = new Date();

    // * Formatear fecha
    const dia = hoy.getDate();

    const mes = hoy.toLocaleDateString("es-CO", {
        month: "short"
    }).replace(".", "").toUpperCase();

    const nombreDia = hoy.toLocaleDateString("es-CO", {
        weekday: "long"
    });

    // * Mostrar fecha
    fechaHoy.textContent = `${dia} ${mes}`;

    diaSemana.textContent = `- ${nombreDia} -`;

    // * Obtener fecha en formato YYYY-MM-DD usando hora local
    const anio = hoy.getFullYear();
    const mesNumero = String(hoy.getMonth() + 1).padStart(2, "0");
    const diaNumero = String(hoy.getDate()).padStart(2, "0");

    const fechaActual = `${anio}-${mesNumero}-${diaNumero}`;

    // * Obtener tareas programadas para hoy
    const tareasHoy = gestor.obtenerTareas().filter(
        tarea => tarea.fecha === fechaActual
    );

    // * Contar tareas completadas
    const tareasCompletadas = tareasHoy.filter(
        tarea => tarea.estado === "completada"
    ).length;

    // * Calcular porcentaje
    const totalTareas = tareasHoy.length;

    const porcentaje = totalTareas > 0
        ? Math.round((tareasCompletadas / totalTareas) * 100)
        : 0;

    // * Actualizar porcentaje
    porcentajeAvance.textContent = `${porcentaje}%`;

    // * Actualizar círculo de progreso
    circuloAvance.style.setProperty(
        "--porcentaje",
        `${porcentaje}%`
    );

    circuloAvance.setAttribute(
        "aria-valuenow",
        porcentaje
    );

    // * Mostrar resumen
    resumenAvance.textContent =
        `${tareasCompletadas} de ${totalTareas} tareas completadas`;

}

// * Renderizar estadísticas generales de tareas
export function renderizarEstadisticas() {

    // * Obtener las tareas almacenadas
    const tareas = gestor.obtenerTareas();

    // * Obtener los elementos del HTML
    const totalCompletadas = document.getElementById("total-completadas");
    const totalPendientes = document.getElementById("total-pendientes");
    const totalVencidas = document.getElementById("total-vencidas");

    // * Calcular cantidades
    const completadas = tareas.filter(
        tarea => tarea.estado === "completada"
    ).length;

    const vencidas = tareas.filter(
        tarea => tarea.estaVencida()
    ).length;

    const pendientes = tareas.filter(
        tarea => tarea.estado !== "completada" && !tarea.estaVencida()
    ).length;

    // * Actualizar el DOM
    totalCompletadas.textContent = completadas;
    totalPendientes.textContent = pendientes;
    totalVencidas.textContent = vencidas;

}

// * Primera renderización
renderizarTareas();
renderizarResumenTareas();