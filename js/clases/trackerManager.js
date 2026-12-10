// * Se importan las clases necesarias
import { Tracker } from "./tracker.js";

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

        const nuevoTracker = new Tracker(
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
                new Tracker(
                    trackerData.id,
                    trackerData.titulo,
                    trackerData.descripcion,
                    trackerData.categoria,
                    trackerData.fechaInicio,
                    trackerData.recurrencia,
                    trackerData.fechaFin,
                    trackerData.estado,
                    trackerData.fechaCreacion,
                    trackerData.periodosPausa ?? []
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
    editarTracker(id, nuevosDatos) {

        const trackerActual = this.obtenerTrackerPorId(id);

        if (!trackerActual) return false;

        trackerActual.titulo = nuevosDatos.titulo;
        trackerActual.descripcion = nuevosDatos.descripcion;
        trackerActual.categoria = nuevosDatos.categoria;
        trackerActual.fechaFin = nuevosDatos.fechaFin ?? null;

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

}