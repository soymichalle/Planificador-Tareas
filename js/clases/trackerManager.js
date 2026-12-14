// * Se importan las clases necesarias
import { tracker } from "./tracker.js";

// * Se define la clave de almacenamiento
const CLAVE_TRACKERS = "planificador_trackers";

// * Obtener fecha local
function obtenerFechaActual() {

    const hoy = new Date();

    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}

// * Obtener el día anterior
function obtenerDiaAnterior(fecha) {

    const dia = new Date(`${fecha}T00:00:00`);

    dia.setDate(dia.getDate() - 1);

    const anio = dia.getFullYear();
    const mes = String(dia.getMonth() + 1).padStart(2, "0");
    const numeroDia = String(dia.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${numeroDia}`;
}

// * Se crea la clase de gestor del tracker
export class trackerManager {

    // * Se define el constructor de la clase
    constructor() {

        this.trackers = [];
        this.currentId = 0;

        this.cargarTrackers();
    }

    // * Se crea el método para agregar un tracker
    agregarTracker(infoTracker) {

        this.currentId++;

        const nuevoTracker = new tracker(
            this.currentId,
            infoTracker.titulo,
            infoTracker.descripcion,
            infoTracker.categoria,
            infoTracker.fechaInicio,
            infoTracker.recurrencia,
            infoTracker.fechaFin ?? null,
            "activo"
        );

        this.trackers.push(nuevoTracker);
        this.guardarTrackers();

        return nuevoTracker;
    }

    // * Se crea el método para guardar trackers
    guardarTrackers() {

        localStorage.setItem(
            CLAVE_TRACKERS,
            JSON.stringify({
                currentId: this.currentId,
                trackers: this.trackers
            })
        );
    }

    // * Se crea el método para cargar trackers
    cargarTrackers() {

        const trackersGuardados = localStorage.getItem(CLAVE_TRACKERS);

        if (!trackersGuardados) return;

        try {

            const datos = JSON.parse(trackersGuardados);

            const trackersArray = Array.isArray(datos)
                ? datos
                : datos.trackers ?? [];

            this.trackers = trackersArray.map(trackerData =>
                new tracker(
                    trackerData.id,
                    trackerData.titulo,
                    trackerData.descripcion,
                    trackerData.categoria,
                    trackerData.fechaInicio,
                    trackerData.recurrencia,
                    trackerData.fechaFin,
                    trackerData.estado,
                    trackerData.fechaCreacion,
                    trackerData.periodosPausa ?? [],
                    trackerData.historialConfiguraciones ?? []
                )
            );

            this.currentId = Math.max(
                datos.currentId ?? 0,
                ...this.trackers.map(tracker => tracker.id)
            );

        } catch (error) {

            console.error(
                "Error al cargar los trackers:",
                error
            );

            this.trackers = [];
            this.currentId = 0;
        }
    }

    // * Se crea el método para obtener todos los trackers
    obtenerTrackers() {

        return this.trackers;
    }

    // * Se crea el método para obtener trackers activos
    obtenerTrackersActivos() {

        return this.trackers.filter(
            tracker => tracker.estado === "activo"
        );
    }

    // * Se crea el método para obtener un tracker por su ID
    obtenerTrackerPorId(id) {

        return this.trackers.find(
            tracker => tracker.id === id
        ) || null;
    }

    // * Se crea el método para editar un tracker
    editarTracker(id, nuevosDatos, opciones = {}) {

        const trackerActual = this.obtenerTrackerPorId(id);

        if (!trackerActual || !nuevosDatos) {
            return false;
        }

        const fechaVigencia = opciones.desdeFecha ??
            obtenerFechaActual();

        if (
            !this.validarFecha(fechaVigencia) ||
            fechaVigencia < trackerActual.fechaInicio
        ) {
            return false;
        }

        const fechaFin = nuevosDatos.fechaFin ?? null;

        if (
            fechaFin &&
            (
                !this.validarFecha(fechaFin) ||
                fechaFin < fechaVigencia
            )
        ) {
            return false;
        }

        if (
            !nuevosDatos.titulo?.trim() ||
            !nuevosDatos.categoria ||
            !this.validarRecurrencia(nuevosDatos.recurrencia)
        ) {
            return false;
        }

        if (!Array.isArray(trackerActual.historialConfiguraciones)) {
            trackerActual.historialConfiguraciones = [];
        }

        const historial = trackerActual.historialConfiguraciones;

        // * Conservar configuración inicial para el historial
        if (historial.length === 0) {

            historial.push({
                fechaVigencia: trackerActual.fechaInicio,
                titulo: trackerActual.titulo,
                descripcion: trackerActual.descripcion,
                categoria: trackerActual.categoria,
                fechaFin: trackerActual.fechaFin,
                recurrencia: this.normalizarRecurrencia(
                    trackerActual.recurrencia
                )
            });

        }

        const nuevaConfiguracion = {
            fechaVigencia,
            titulo: nuevosDatos.titulo.trim(),
            descripcion: nuevosDatos.descripcion ?? "",
            categoria: nuevosDatos.categoria,
            fechaFin,
            recurrencia: this.normalizarRecurrencia(
                nuevosDatos.recurrencia
            )
        };

        // * Reemplazar configuración de la misma fecha
        const indiceExistente = historial.findIndex(
            item => item.fechaVigencia === fechaVigencia
        );

        if (indiceExistente !== -1) {

            historial[indiceExistente] = nuevaConfiguracion;

        } else {

            historial.push(nuevaConfiguracion);

        }

        historial.sort((a, b) =>
            a.fechaVigencia.localeCompare(b.fechaVigencia)
        );

        // * Actualizar información principal del tracker
        trackerActual.titulo = nuevaConfiguracion.titulo;
        trackerActual.descripcion = nuevaConfiguracion.descripcion;
        trackerActual.categoria = nuevaConfiguracion.categoria;
        trackerActual.fechaFin = nuevaConfiguracion.fechaFin;
        trackerActual.recurrencia = nuevaConfiguracion.recurrencia;

        this.guardarTrackers();

        return true;
    }

    // * Se crea el método para pausar un tracker
    pausarTracker(id) {

        const trackerActual = this.obtenerTrackerPorId(id);

        if (!trackerActual || trackerActual.estado !== "activo") {
            return false;
        }

        if (!Array.isArray(trackerActual.periodosPausa)) {
            trackerActual.periodosPausa = [];
        }

        trackerActual.periodosPausa.push({
            fechaInicio: obtenerFechaActual(),
            fechaFin: null
        });

        trackerActual.estado = "pausado";

        this.guardarTrackers();

        return true;
    }

    // * Se crea metodo para reactivar un tracker
    reactivarTracker(id) {

        const trackerActual = this.obtenerTrackerPorId(id);

        if (!trackerActual || trackerActual.estado !== "pausado") {
            return false;
        }

        const pausaActual = trackerActual.periodosPausa
            .find(periodo => periodo.fechaFin === null);

        if (pausaActual) {

            const hoy = obtenerFechaActual();
            const ultimoDiaPausa = obtenerDiaAnterior(hoy);

            // * Si se pausó y reactivó el mismo día,
            // * no hubo días completos de pausa
            if (ultimoDiaPausa < pausaActual.fechaInicio) {

                trackerActual.periodosPausa =
                    trackerActual.periodosPausa.filter(
                        periodo => periodo !== pausaActual
                    );

            } else {

                pausaActual.fechaFin = ultimoDiaPausa;

            }
        }

        trackerActual.estado = "activo";

        this.guardarTrackers();

        return true;
    }

    // * Se crea el método para archivar un tracker
    archivarTracker(id) {

        const trackerActual = this.obtenerTrackerPorId(id);

        if (!trackerActual || trackerActual.estado === "archivado") {
            return false;
        }

        trackerActual.estado = "archivado";

        this.guardarTrackers();

        return true;
    }


    // * Se crea metodo para validar fecha en formato YYYY-MM-DD
    validarFecha(fecha) {

        if (typeof fecha !== "string") return false;

        if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
            return false;
        }

        const [anio, mes, dia] = fecha.split("-").map(Number);

        const fechaValidada = new Date(anio, mes - 1, dia);

        return (
            fechaValidada.getFullYear() === anio &&
            fechaValidada.getMonth() === mes - 1 &&
            fechaValidada.getDate() === dia
        );
    }

    // * Se crea metodo para validar configuración de recurrencia
    validarRecurrencia(recurrencia) {

        if (!recurrencia || typeof recurrencia !== "object") {
            return false;
        }

        const { frecuencia, intervalo } = recurrencia;

        if (!["diaria", "semanal", "mensual"].includes(frecuencia)) {
            return false;
        }

        if (
            !Number.isInteger(Number(intervalo)) ||
            Number(intervalo) < 1
        ) {
            return false;
        }

        // * Validación semanal
        if (frecuencia === "semanal") {

            const dias = recurrencia.diasSemana;

            if (!Array.isArray(dias) || dias.length === 0) {
                return false;
            }

            if (!dias.every(dia =>
                Number.isInteger(dia) && dia >= 0 && dia <= 6
            )) {
                return false;
            }

            if (new Set(dias).size !== dias.length) {
                return false;
            }
        }

        // * Validación mensual
        if (frecuencia === "mensual") {

            const diaMes = recurrencia.diaMes;

            const diaValido =
                diaMes === "ultimo" ||
                (
                    Number.isInteger(Number(diaMes)) &&
                    Number(diaMes) >= 1 &&
                    Number(diaMes) <= 31
                );

            if (!diaValido) return false;
        }

        return true;
    }

    // * Se crea metodo para configuración de recurrencia
    normalizarRecurrencia(recurrencia) {

        const configuracion = {
            frecuencia: recurrencia.frecuencia,
            intervalo: Number(recurrencia.intervalo)
        };

        if (configuracion.frecuencia === "semanal") {

            configuracion.diasSemana = [
                ...new Set(recurrencia.diasSemana.map(Number))
            ].sort((a, b) => a - b);

        }

        if (configuracion.frecuencia === "mensual") {

            configuracion.diaMes =
                recurrencia.diaMes === "ultimo"
                    ? "ultimo"
                    : Number(recurrencia.diaMes);

        }

        return configuracion;
    }
    
    // * Se crea metodo para obtener la configuración vigente en una fecha
    obtenerConfiguracionEnFecha(id, fecha) {

        const trackerActual = this.obtenerTrackerPorId(id);

        if (!trackerActual || !this.validarFecha(fecha)) {
            return null;
        }

        const configuracionBase = {
            fechaVigencia: trackerActual.fechaInicio,
            titulo: trackerActual.titulo,
            descripcion: trackerActual.descripcion,
            categoria: trackerActual.categoria,
            fechaFin: trackerActual.fechaFin,
            recurrencia: trackerActual.recurrencia
        };

        const historial = [
            ...(trackerActual.historialConfiguraciones ?? [])
        ].sort((a, b) =>
            a.fechaVigencia.localeCompare(b.fechaVigencia)
        );

        const configuracionVigente = historial
            .filter(item => item.fechaVigencia <= fecha)
            .at(-1);

        if (!configuracionVigente) {
            return configuracionBase;
        }

        return {
            fechaVigencia: configuracionVigente.fechaVigencia,
            titulo: configuracionVigente.titulo,
            descripcion: configuracionVigente.descripcion,
            categoria: configuracionVigente.categoria,
            fechaFin: configuracionVigente.fechaFin,
            recurrencia: configuracionVigente.recurrencia
        };
    }
}