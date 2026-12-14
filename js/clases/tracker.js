// * Se crea la clase Tracker
export class tracker {

    constructor(
        id,
        titulo,
        descripcion,
        categoria,
        fechaInicio,
        recurrencia,
        fechaFin = null,
        estado = "activo",
        fechaCreacion = new Date().toISOString(),
        periodosPausa = [],
        historialConfiguraciones = []
    ) {

        this.id = id;
        this.titulo = titulo;
        this.descripcion = descripcion;
        this.categoria = categoria;

        this.fechaInicio = fechaInicio;
        this.fechaFin = fechaFin;

        this.recurrencia = recurrencia;
        this.estado = estado;

        this.fechaCreacion = fechaCreacion;
        this.periodosPausa = periodosPausa;

        this.historialConfiguraciones = historialConfiguraciones;
    }

}