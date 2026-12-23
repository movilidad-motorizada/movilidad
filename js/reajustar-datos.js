// ============================================
// CONFIGURACIÓN
// ============================================

const databaseURL =
    "https://proyecto-movilidad-18726-default-rtdb.europe-west1.firebasedatabase.app";

const FECHA_ORIGEN = "2026-12-21";

let resultadoAnalisis = null;


// ============================================
// MOSTRAR MENSAJES
// ============================================

function estado(mensaje) {

    const elemento = document.getElementById("estado");

    if (elemento) {
        elemento.textContent = mensaje;
    }
}


// ============================================
// OBTENER FECHA DESDE TIMESTAMP
// ============================================

function obtenerFecha(timestamp) {

    const numero = Number(timestamp);

    if (!Number.isFinite(numero) || numero <= 0) {
        return null;
    }

    // Firebase puede almacenar segundos o milisegundos.
    const milisegundos =
        numero < 100000000000 ? numero * 1000 : numero;

    const fecha = new Date(milisegundos);

    if (isNaN(fecha.getTime())) {
        return null;
    }

    // Fecha correspondiente a España.
    const partes = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Madrid",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(fecha);

    const valores = {};

    partes.forEach(function(parte) {
        valores[parte.type] = parte.value;
    });

    return (
        valores.year + "-" +
        valores.month + "-" +
        valores.day
    );
}


// ============================================
// CARGAR PACIENTES
// ============================================

async function cargarPacientes() {

    const usuario = localStorage.getItem("usuarioActivo");
    const rol = localStorage.getItem("rolActivo");
    const sedeId = localStorage.getItem("sedeId");

    if (!usuario) {
        window.location.href = "login.html";
        return;
    }

    const select = document.getElementById("paciente");

    select.innerHTML =
        '<option value="">Selecciona un paciente</option>';

    try {

        const respuesta = await fetch(
            databaseURL + "/pacientes.json"
        );

        if (!respuesta.ok) {
            throw new Error("Error HTTP: " + respuesta.status);
        }

        const pacientes = await respuesta.json();

        if (!pacientes || pacientes.error) {
            throw new Error(
                pacientes?.error || "No hay pacientes disponibles"
            );
        }

        let contador = 0;

        for (const id in pacientes) {

            const paciente = pacientes[id];

            const autorizado =
                rol === "admin" ||
                (rol === "fisio" && paciente.sedeId === sedeId);

            if (!autorizado) {
                continue;
            }

            const opcion = document.createElement("option");

            opcion.value = id;
            opcion.textContent = paciente.nombre || id;

            select.appendChild(opcion);

            contador++;
        }

        select.disabled = false;

        document.getElementById("analizar").disabled =
            contador === 0;

        estado(contador + " pacientes disponibles.");

    } catch (error) {

        console.error("Error cargando pacientes:", error);

        estado("Error al cargar pacientes: " + error.message);
    }
}


// ============================================
// ANALIZAR SESIONES
// ============================================

async function analizarPaciente() {

    const idPaciente =
        document.getElementById("paciente").value;

    if (!idPaciente) {
        estado("Selecciona primero un paciente.");
        return;
    }

    const botonAnalizar =
        document.getElementById("analizar");

    botonAnalizar.disabled = true;

    document.getElementById("exportar").disabled = true;

    resultadoAnalisis = null;

    estado("Analizando sesiones del paciente...");

    try {

        // Recuperar datos del paciente.
        const respuesta = await fetch(
            databaseURL + "/pacientes/" +
            encodeURIComponent(idPaciente) + ".json"
        );

        if (!respuesta.ok) {
            throw new Error("Error HTTP: " + respuesta.status);
        }

        const paciente = await respuesta.json();

        if (!paciente || paciente.error) {
            throw new Error(
                paciente?.error || "Paciente no encontrado"
            );
        }

        // Sesiones almacenadas en la fecha incorrecta.
        const sesiones =
            paciente.sesiones?.[FECHA_ORIGEN];

        if (!sesiones) {

            estado(
                "No existen sesiones almacenadas en " +
                FECHA_ORIGEN
            );

            return;
        }

        // Agrupar sesiones por fecha real.
        const agrupadas = {};

        const incidencias = [];

        let totalSesiones = 0;

        for (const idSesion in sesiones) {

            const sesion = sesiones[idSesion];

            const fechaReal =
                obtenerFecha(sesion.timestamp);

            if (!fechaReal) {

                incidencias.push(
                    "Timestamp inválido en sesión " + idSesion
                );

                continue;
            }

            const tiempo = Number(
                sesion.tiempo_movimiento
            );

            if (
                sesion.tiempo_movimiento == null ||
                sesion.tiempo_movimiento === "" ||
                !Number.isFinite(tiempo) ||
                tiempo < 0
            ) {

                incidencias.push(
                    "Tiempo inválido en sesión " + idSesion
                );

                continue;
            }

            if (!agrupadas[fechaReal]) {

                agrupadas[fechaReal] = {
                    fecha: fechaReal,
                    sesiones: {},
                    cantidad: 0,
                    tiempoTotal: 0
                };
            }

            agrupadas[fechaReal].sesiones[idSesion] =
                sesion;

            agrupadas[fechaReal].cantidad++;

            agrupadas[fechaReal].tiempoTotal +=
                tiempo;

            totalSesiones++;
        }

        // Guardar resultado para el informe.
        resultadoAnalisis = {
            pacienteId: idPaciente,
            fechaOrigen: FECHA_ORIGEN,
            fechaAnalisis: new Date().toISOString(),
            totalSesiones: totalSesiones,
            agrupadas: agrupadas,
            incidencias: incidencias
        };

        // Mostrar resultados.
        mostrarResultados(resultadoAnalisis);
        const botonAplicar = document.getElementById("aplicar");
        const confirmacion = document.getElementById("confirmacion");

        const fechasReparables = Object.keys(
            resultadoAnalisis.agrupadas
        ).filter(function(fecha) {
            return fecha !== FECHA_ORIGEN;
        });

        botonAplicar.disabled = true;

        confirmacion.checked = false;

        confirmacion.disabled = fechasReparables.length === 0;

        document.getElementById("exportar").disabled =
            false;

        estado(
            "Análisis completado. " +
            totalSesiones +
            " sesiones clasificadas. " +
            "No se ha modificado Firebase."
        );

    } catch (error) {

        console.error("Error analizando paciente:", error);

        estado(
            "Error durante el análisis: " +
            error.message
        );

    } finally {

        botonAnalizar.disabled = false;
    }
}


// ============================================
// MOSTRAR RESULTADOS
// ============================================

function mostrarResultados(resultado) {

    const contenedor =
        document.getElementById("resultado");

    const resumen =
        document.getElementById("resumen");

    const detalle =
        document.getElementById("detalle");

    const incidencias =
        document.getElementById("incidencias");

    contenedor.hidden = false;

    resumen.textContent =
        "Sesiones clasificadas: " +
        resultado.totalSesiones;

    detalle.innerHTML = "";

    incidencias.innerHTML = "";

    const fechas = Object.keys(
        resultado.agrupadas
    ).sort();

    fechas.forEach(function(fecha) {

        const grupo =
            resultado.agrupadas[fecha];

        const fila =
            document.createElement("tr");

        const columnaFecha =
            document.createElement("td");

        columnaFecha.textContent = fecha;

        const columnaSesiones =
            document.createElement("td");

        columnaSesiones.textContent =
            grupo.cantidad;

        const columnaTiempo =
            document.createElement("td");

        columnaTiempo.textContent =
            grupo.tiempoTotal;

        const columnaEstado =
            document.createElement("td");

        columnaEstado.textContent =
            fecha === FECHA_ORIGEN
                ? "Conservar en origen"
                : "Pendiente de crear";

        fila.append(
            columnaFecha,
            columnaSesiones,
            columnaTiempo,
            columnaEstado
        );

        detalle.appendChild(fila);
    });

    resultado.incidencias.forEach(function(error) {

        const li = document.createElement("li");

        li.textContent = error;

        incidencias.appendChild(li);
    });

    if (resultado.incidencias.length === 0) {

        const li = document.createElement("li");

        li.textContent = "Sin incidencias.";

        incidencias.appendChild(li);
    }
}


// ============================================
// DESCARGAR INFORME JSON
// ============================================

function descargarInforme() {

    if (!resultadoAnalisis) {
        estado("Primero debes analizar un paciente.");
        return;
    }

    const contenido = JSON.stringify(
        resultadoAnalisis,
        null,
        2
    );

    const archivo = new Blob(
        [contenido],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(archivo);

    const enlace = document.createElement("a");

    enlace.href = url;

    enlace.download =
        "reajuste_" +
        resultadoAnalisis.pacienteId +
        ".json";

    document.body.appendChild(enlace);

    enlace.click();

    enlace.remove();

    URL.revokeObjectURL(url);
}


// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener("DOMContentLoaded", function() {

    cargarPacientes();

    document.getElementById("analizar")
        .addEventListener("click", analizarPaciente);

    document.getElementById("exportar")
        .addEventListener("click", descargarInforme);

    document.getElementById("paciente")
        .addEventListener("change", function() {

            resultadoAnalisis = null;

            document.getElementById("exportar").disabled =
                true;

            document.getElementById("resultado").hidden =
                true;

        });
    const confirmacion = document.getElementById("confirmacion");

    const botonAplicar = document.getElementById("aplicar");

    confirmacion.addEventListener("change", function() {

        const hayDatos = resultadoAnalisis &&
            Object.keys(resultadoAnalisis.agrupadas).some(
                function(fecha) {
                    return fecha !== FECHA_ORIGEN;
                }
            );

        botonAplicar.disabled = !this.checked || !hayDatos;

    });
    document.getElementById("aplicar").addEventListener("click", repararDatos);

});
async function repararDatos() {

    if (!resultadoAnalisis) {
        estado("Primero debes analizar un paciente.");
        return;
    }

    if (!document.getElementById("confirmacion").checked) {
        estado("Debes confirmar la reparación.");
        return;
    }

    const pacienteId = resultadoAnalisis.pacienteId;

    const fechas = Object.keys(
        resultadoAnalisis.agrupadas
    ).filter(function(fecha) {
        return fecha !== FECHA_ORIGEN;
    });

    if (resultadoAnalisis.incidencias.some(function(texto) {
        return texto.includes("inválido");
    })) {
        estado("Hay sesiones inválidas. No se aplicarán cambios.");
        return;
    }

    const confirmado = confirm(
        "Se crearán registros en " + fechas.length +
        " fechas. No se modificarán los registros del " +
        FECHA_ORIGEN + ". ¿Continuar?"
    );

    if (!confirmado) {
        return;
    }

    const boton = document.getElementById("aplicar");

    boton.disabled = true;

    try {

        // Recuperar el estado actual antes de escribir.
        const respuesta = await fetch(
            databaseURL + "/pacientes/" +
            encodeURIComponent(pacienteId) + ".json"
        );

        if (!respuesta.ok) {
            throw new Error("Error al consultar el paciente.");
        }

        const paciente = await respuesta.json();

        if (!paciente || paciente.error) {
            throw new Error("No se pudieron verificar los datos.");
        }

        const actualizaciones = {};

        for (const fecha of fechas) {

            const grupo = resultadoAnalisis.agrupadas[fecha];

            // No sobrescribir movimientos existentes.
            if (paciente.movimiento?.[fecha] !== undefined) {
                throw new Error(
                    "Ya existe movimiento en " + fecha +
                    ". Reparación cancelada."
                );
            }

            // No sobrescribir sesiones existentes.
            for (const idSesion in grupo.sesiones) {

                if (
                    paciente.sesiones?.[fecha]?.[idSesion] !== undefined
                ) {
                    throw new Error(
                        "La sesión " + idSesion +
                        " ya existe en " + fecha +
                        ". Reparación cancelada."
                    );
                }

                actualizaciones[
                    "sesiones/" + fecha + "/" + idSesion
                ] = grupo.sesiones[idSesion];
            }

            actualizaciones[
                "movimiento/" + fecha + "/tiempo"
            ] = grupo.tiempoTotal;
        }

        if (Object.keys(actualizaciones).length === 0) {
            estado("No hay registros nuevos que crear.");
            return;
        }

        // Crear registros mediante PATCH.
        const escritura = await fetch(
            databaseURL + "/pacientes/" +
            encodeURIComponent(pacienteId) + ".json",
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(actualizaciones)
            }
        );

        if (!escritura.ok) {
            throw new Error(
                "Firebase rechazó la escritura: HTTP " +
                escritura.status
            );
        }

        const respuestaEscritura = await escritura.json();

        if (respuestaEscritura?.error) {
            throw new Error(respuestaEscritura.error);
        }

        estado(
            "Reparación completada. Se han creado registros " +
            "en " + fechas.length + " fechas. " +
            "Los originales del 21-12-2026 permanecen intactos."
        );

        resultadoAnalisis = null;

        document.getElementById("confirmacion").checked = false;
        document.getElementById("exportar").disabled = true;

    } catch (error) {

        console.error("Error reparando datos:", error);

        estado("No se pudo completar la reparación: " + error.message);

    } finally {

        boton.disabled = true;
    }
}