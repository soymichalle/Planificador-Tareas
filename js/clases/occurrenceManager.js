// * Se importan las clases necesarias
import { occurrence } from "./occurrence.js";

// * Se define la clave de almacenamiento
const CLAVE_OCURRENCIAS = "planificador_ocurrencias";

// * Se crea la clase de gestor de ocurrencias
export class occurrenceManager {

    // * Se define el constructor
    constructor() {

        this.ocurrencias = [];
        this.currentId = 0;

        this.cargarOcurrencias();
    }

    // * Obtener fecha local en formato YYYY-MM-DD
    obtenerFechaLocal(fecha) {

        const anio = fecha.getFullYear();
        const mes = String(fecha.getMonth() + 1).padStart(2, "0");
        const dia = String(fecha.getDate()).padStart(2, "0");

        return `${anio}-${mes}-${dia}`;
    }

    // * Convertir fecha de texto a fecha local
    convertirFecha(fecha) {

        if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
            return null;
        }

        const [anio, mes, dia] = fecha.split("-").map(Number);

        const fechaConvertida = new Date(anio, mes - 1, dia);

        // * Comprobar que la fecha sea real
        if (
            fechaConvertida.getFullYear() !== anio ||
            fechaConvertida.getMonth() !== mes - 1 ||
            fechaConvertida.getDate() !== dia
        ) {
            return null;
        }

        return fechaConvertida;
    }

    // * Obtener diferencia en días entre dos fechas
    diferenciaDias(fechaInicial, fechaFinal) {

        const milisegundosDia = 24 * 60 * 60 * 1000;

        const inicio = Date.UTC(
            fechaInicial.getFullYear(),
            fechaInicial.getMonth(),
            fechaInicial.getDate()
        );

        const final = Date.UTC(
            fechaFinal.getFullYear(),
            fechaFinal.getMonth(),
            fechaFinal.getDate()
        );

        return Math.round((final - inicio) / milisegundosDia);
    }

    // * Obtener el lunes de la semana correspondiente
    obtenerInicioSemana(fecha) {

        const inicio = new Date(fecha);

        const diaSemana = inicio.getDay();

        const diferencia = diaSemana === 0
            ? 6
            : diaSemana - 1;

        inicio.setDate(inicio.getDate() - diferencia);

        return inicio;
    }

    // * Determinar si una fecha corresponde a la recurrencia
    debeGenerarEnFecha(tracker, fecha) {

        const recurrencia = tracker.recurrencia;

        if (!recurrencia) return false;

        const intervalo = Number(recurrencia.intervalo);

        if (!Number.isInteger(intervalo) || intervalo < 1) {
            return false;
        }

        const fechaInicio = this.convertirFecha(tracker.fechaInicio);

        if (!fechaInicio || fecha < fechaInicio) {
            return false;
        }

        // * Recurrencia diaria
        if (recurrencia.frecuencia === "diaria") {

            const diferencia = this.diferenciaDias(
                fechaInicio,
                fecha
            );

            return diferencia % intervalo === 0;
        }

        // * Recurrencia semanal
        if (recurrencia.frecuencia === "semanal") {

            const diasSemana = Array.isArray(recurrencia.diasSemana)
                ? recurrencia.diasSemana
                : [fechaInicio.getDay()];

            if (!diasSemana.includes(fecha.getDay())) {
                return false;
            }

            const semanaInicio = this.obtenerInicioSemana(fechaInicio);
            const semanaActual = this.obtenerInicioSemana(fecha);

            const diferenciaSemanas = Math.floor(
                this.diferenciaDias(semanaInicio, semanaActual) / 7
            );

            return diferenciaSemanas % intervalo === 0;
        }

        // * Recurrencia mensual
        if (recurrencia.frecuencia === "mensual") {

            const diferenciaMeses =
                (fecha.getFullYear() - fechaInicio.getFullYear()) * 12 +
                (fecha.getMonth() - fechaInicio.getMonth());

            if (diferenciaMeses % intervalo !== 0) {
                return false;
            }

            const diaConfigurado = Number(
                recurrencia.diaMes ?? fechaInicio.getDate()
            );

            if (
                !Number.isInteger(diaConfigurado) ||
                diaConfigurado < 1 ||
                diaConfigurado > 31
            ) {
                return false;
            }

            const ultimoDiaMes = new Date(
                fecha.getFullYear(),
                fecha.getMonth() + 1,
                0
            ).getDate();

            const diaEsperado = Math.min(
                diaConfigurado,
                ultimoDiaMes
            );

            return fecha.getDate() === diaEsperado;
        }

        return false;
    }

    // * Generar ocurrencias para un periodo consultado
    generarOcurrencias(tracker, fechaDesde, fechaHasta) {

        if (!tracker || tracker.estado !== "activo") {
            return [];
        }

        const inicio = this.convertirFecha(fechaDesde);
        const fin = this.convertirFecha(fechaHasta);
        const inicioTracker = this.convertirFecha(tracker.fechaInicio);

        if (!inicio || !fin || !inicioTracker || inicio > fin) {
            return [];
        }

        const fechaFinalTracker = tracker.fechaFin
            ? this.convertirFecha(tracker.fechaFin)
            : null;

        if (tracker.fechaFin && !fechaFinalTracker) {
            return [];
        }

        const fechaInicial = new Date(
            Math.max(inicio.getTime(), inicioTracker.getTime())
        );

        const fechaFinal = fechaFinalTracker &&
            fechaFinalTracker < fin
            ? fechaFinalTracker
            : fin;

        const creadas = [];

        // * Recorrer únicamente el periodo solicitado
        for (
            let fecha = new Date(fechaInicial);
            fecha <= fechaFinal;
            fecha.setDate(fecha.getDate() + 1)
        ) {

            if (!this.debeGenerarEnFecha(tracker, fecha)) {
                continue;
            }

            const fechaProgramada = this.obtenerFechaLocal(fecha);

            // * No generar ocurrencias durante periodos de pausa
            if (this.estaEnPausa(tracker, fechaProgramada)) {
                continue;
            }

            // * Evitar ocurrencias duplicadas
            const yaExiste = this.ocurrencias.some(
                item =>
                    item.trackerId === tracker.id &&
                    item.fechaProgramada === fechaProgramada
            );

            if (yaExiste) continue;

            this.currentId++;

            const nuevaOcurrencia = new occurrence(
                this.currentId,
                tracker.id,
                fechaProgramada
            );

            this.ocurrencias.push(nuevaOcurrencia);
            creadas.push(nuevaOcurrencia);
        }

        if (creadas.length > 0) {
            this.guardarOcurrencias();
        }

        return creadas;
    }

    // * Guardar ocurrencias
    guardarOcurrencias() {

        localStorage.setItem(
            CLAVE_OCURRENCIAS,
            JSON.stringify({
                currentId: this.currentId,
                ocurrencias: this.ocurrencias
            })
        );
    }

    // * Cargar ocurrencias
    cargarOcurrencias() {

        const ocurrenciasGuardadas = localStorage.getItem(
            CLAVE_OCURRENCIAS
        );

        if (!ocurrenciasGuardadas) return;

        try {

            const datos = JSON.parse(ocurrenciasGuardadas);

            const ocurrenciasArray = Array.isArray(datos)
                ? datos
                : datos.ocurrencias ?? [];

            this.ocurrencias = ocurrenciasArray.map(datosOcurrencia =>
                new occurrence(
                    datosOcurrencia.id,
                    datosOcurrencia.trackerId,
                    datosOcurrencia.fechaProgramada,
                    datosOcurrencia.fechaReprogramada,
                    datosOcurrencia.estado,
                    datosOcurrencia.fechaCumplimiento,
                    datosOcurrencia.fechaCreacion,
                    datosOcurrencia.motivoSuspension
                )
            );

            this.currentId = Math.max(
                datos.currentId ?? 0,
                ...this.ocurrencias.map(item => item.id)
            );

        } catch (error) {

            console.error(
                "Error al cargar las ocurrencias:",
                error
            );

            this.ocurrencias = [];
            this.currentId = 0;
        }
    }

    // * Obtener todas las ocurrencias
    obtenerOcurrencias() {

        return this.ocurrencias;

    }

    // * Obtener ocurrencias de un tracker
    obtenerOcurrenciasPorTracker(trackerId) {

        return this.ocurrencias.filter(
            item => item.trackerId === trackerId
        );
    }

    // * Obtener una ocurrencia por su ID
    obtenerOcurrenciaPorId(id) {

        return this.ocurrencias.find(
            item => item.id === id
        ) || null;
    }

    // * Obtener ocurrencias de un periodo
    obtenerOcurrenciasPorRango(fechaDesde, fechaHasta) {

        const inicio = this.convertirFecha(fechaDesde);
        const fin = this.convertirFecha(fechaHasta);

        if (!inicio || !fin || inicio > fin) return [];

        return this.ocurrencias.filter(item => {

            const fechaEfectiva = this.convertirFecha(
                item.obtenerFechaEfectiva()
            );

            return fechaEfectiva &&
                fechaEfectiva >= inicio &&
                fechaEfectiva <= fin;
        });
    }

    // * Marcar una ocurrencia como completada
    completarOcurrencia(id) {

        const item = this.obtenerOcurrenciaPorId(id);

        if (!item || item.estado !== "pendiente") {
            return false;
        }

        item.estado = "completada";
        item.fechaCumplimiento = new Date().toISOString();

        this.guardarOcurrencias();

        return true;
    }

    // * Revertir el cumplimiento
    deshacerCumplimiento(id) {

        const item = this.obtenerOcurrenciaPorId(id);

        if (!item || item.estado !== "completada") {
            return false;
        }

        item.estado = "pendiente";
        item.fechaCumplimiento = null;

        this.guardarOcurrencias();

        return true;
    }

    // * Reprogramar una ocurrencia individual
    reprogramarOcurrencia(id, nuevaFecha) {

        const item = this.obtenerOcurrenciaPorId(id);
        const fechaValida = this.convertirFecha(nuevaFecha);

        if (
            !item ||
            item.estado !== "pendiente" ||
            !fechaValida
        ) {
            return false;
        }

        item.fechaReprogramada = nuevaFecha;

        this.guardarOcurrencias();

        return true;
    }

    // * Suspender una ocurrencia
    suspenderOcurrencia(id) {

        const item = this.obtenerOcurrenciaPorId(id);

        if (!item || item.estado !== "pendiente") {
            return false;
        }

        item.estado = "suspendida";
        item.motivoSuspension = "manual";

        this.guardarOcurrencias();

        return true;

    }

    // * Comprobar si una fecha pertenece a un periodo de pausa
    estaEnPausa(tracker, fecha) {

        return (tracker.periodosPausa ?? []).some(periodo => {

            const dentroDelInicio = fecha >= periodo.fechaInicio;

            const dentroDelFin = periodo.fechaFin === null ||
                fecha <= periodo.fechaFin;

            return dentroDelInicio && dentroDelFin;
        });
    }

    // * Sincronizar ocurrencias con los periodos de pausa
    sincronizarPausas(tracker) {

        if (!tracker || !tracker.periodosPausa?.length) {
            return;
        }

        let huboCambios = false;

        this.ocurrencias.forEach(item => {

            if (
                item.trackerId !== tracker.id ||
                item.estado !== "pendiente"
            ) {
                return;
            }

            const fecha = item.obtenerFechaEfectiva();

            if (this.estaEnPausa(tracker, fecha)) {

                item.estado = "suspendida";
                item.motivoSuspension = "pausa_tracker";

                huboCambios = true;
            }

        });

        if (huboCambios) {
            this.guardarOcurrencias();
        }
    }

    // * Eliminar una ocurrencia individual
    eliminarOcurrencia(id) {

        const item = this.obtenerOcurrenciaPorId(id);

        if (!item || item.estado === "omitida") {
            return false;
        }

        item.estado = "omitida";
        item.fechaCumplimiento = null;
        item.motivoSuspension = "eliminacion_manual";

        this.guardarOcurrencias();

        return true;
    }

}