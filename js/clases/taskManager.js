// * Se importan las clases necesarias
import { Task } from "./task.js";

// * Se crea la clase de gestor de tareas
export class taskManager {

    // * Se define el constructor de la clase
    constructor() {

        this.tareas = [];
        this.currentId = 0;
        this.cargarTareas();

    }

    // * Se crea el método para agregar una tarea al gestor
    agregarTarea(infoTarea) {

        this.currentId++;

        const nuevaTarea = new Task(
            this.currentId,
            infoTarea.titulo,
            infoTarea.descripcion,
            infoTarea.categoria,
            infoTarea.fecha,
            infoTarea.estado,
        )

        this.tareas.push(nuevaTarea);
        this.guardarTareas();

        return nuevaTarea;
    }

    // * Se crea el método para obtener todas las tareas del gestor
    obtenerTareas() {

        return this.tareas;

    }

    // * Método para obtener una tarea por su ID
    obtenerTareaPorId(idTarea) {

        return this.tareas.find(
            tarea => tarea.id === idTarea
        );
    }


    // * Se crea el método para eliminar una tarea del gestor
    eliminarTarea(tareaId) {

        const existe = this.obtenerTareaPorId(tareaId);

        if (!existe) return false;

        this.tareas = this.tareas.filter(
            tarea => tarea.id !== tareaId
        );

        this.guardarTareas();

        return true;
    }

    // * Se crea el método para completar una tarea del gestor
    completarTarea(id) {

        const tarea = this.obtenerTareaPorId(id);

        if (!tarea) return false;

        tarea.estado = tarea.estado === "completada"
            ? (tarea.estaVencida() ? "vencida" : "pendiente")
            : "completada";

        this.guardarTareas();

        return true;

    }

    // * Método para editar una tarea
    editarTarea(tareaId, nuevosDatos) {

        const tarea = this.obtenerTareaPorId(tareaId);

        if (!tarea) return false;

        tarea.titulo = nuevosDatos.titulo;
        tarea.descripcion = nuevosDatos.descripcion;
        tarea.categoria = nuevosDatos.categoria;
        tarea.fecha = nuevosDatos.fecha;

        this.guardarTareas();

        return true;
    }

    // * Guardar tareas en localStorage
    guardarTareas() {

        localStorage.setItem(
            "planificador_tareas",
            JSON.stringify({
                tareas: this.tareas,
                currentId: this.currentId
            })
        );

    }

    // * Recuperar tareas de localStorage
    cargarTareas() {

        const datosGuardados = localStorage.getItem("planificador_tareas");

        if (!datosGuardados) {
            return;
        }

        try {

            const datos = JSON.parse(datosGuardados);

            this.tareas = datos.tareas.map(tarea => {

                return new Task(
                    tarea.id,
                    tarea.titulo,
                    tarea.descripcion,
                    tarea.categoria,
                    tarea.fecha,
                    tarea.estado
                );

            });

            this.currentId = datos.currentId ??
                Math.max(0, ...this.tareas.map(tarea => tarea.id));

        } catch (error) {

            console.error("Error al recuperar las tareas:", error);

            this.tareas = [];
            this.currentId = 0;

        }
    }

    // * Método para buscar tareas
    buscarTareas(termino) {

        // * Normalizar el texto de búsqueda
        const normalizar = texto => {

            return String(texto ?? "")
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .trim();

        };

        const busqueda = normalizar(termino);

        if (!busqueda) {
            return [];
        }

        return this.tareas.filter(tarea =>
            normalizar(tarea.titulo).includes(busqueda)
        );
    }
}