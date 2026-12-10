// * Se crea la clase Tracker
export class Tracker {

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
        periodosPausa = []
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
    }

}