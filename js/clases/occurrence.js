 // * Se crea la clase de ocurrencia
export class occurrence {

    constructor(
        id,
        trackerId,
        fechaProgramada,
        fechaReprogramada = null,
        estado = "pendiente",
        fechaCumplimiento = null,
        fechaCreacion = new Date().toISOString(),
        motivoSuspension = null
    ) {

        this.id = id;
        this.trackerId = trackerId;

        this.fechaProgramada = fechaProgramada;
        this.fechaReprogramada = fechaReprogramada;

        this.estado = estado;

        this.fechaCumplimiento = fechaCumplimiento;
        this.fechaCreacion = fechaCreacion;

        this.motivoSuspension = motivoSuspension;
    }

    obtenerFechaEfectiva() {
        return this.fechaReprogramada || this.fechaProgramada;
    }

}