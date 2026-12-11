// ✅ Importar Firebase (v9)
//import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
//import { getDatabase, ref, get } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

import {
    initializeApp,
    getApps,
    getApp
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';

import {
    getStorage,
    ref as storageRef,
    uploadBytes,
    getDownloadURL,
    deleteObject
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-storage.js';

import {
    getDatabase,
    ref as dbRef,
    get,
    set,
    push,
    remove
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js';


// ✅ Configuración de tu proyecto (ajusta si es necesario)
const firebaseConfig = {
    //databaseURL: "https://movilidad-motorizada-default-rtdb.europe-west1.firebasedatabase.app/"
    databaseURL: "https://proyecto-movilidad-18726-default-rtdb.europe-west1.firebasedatabase.app/"
};

const app = getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig);

const storage = getStorage(
    app,
    "gs://proyecto-movilidad-18726.firebasestorage.app"
);
const database = getDatabase(app);

const listaEnlaces = ["sedes.html", "pacientes.html", "gestion.html", "documentos.html"];
const nombreEnlaces = ["Sedes", "Pacientes", "Gestión", "Documentos"];
// ✅ Inicializar Firebase
//const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

document.addEventListener("DOMContentLoaded", () => {
    comprobarSesion();
    mostrarPacientes();
    conectarLogout();
    agregarOpcionesAdmin();
    establecerUsuario();
});


function agregarOpcionesAdmin() {

    const rol = localStorage.getItem("rolActivo");
    console.log("Rol del usuario activo:", rol); // Depuración  
    const menu = document.querySelector(".menu ul");
    let li = document.createElement("li");
    if (rol === "admin") {
        for (let i = 0; i < listaEnlaces.length; i++) {
            li = document.createElement("li");
            const enlace = listaEnlaces[i];
            const nombre = nombreEnlaces[i];
            li.innerHTML = `
                <a href="${enlace}">${nombre}</a>
            `;
            menu.appendChild(li);
        }
    }else{
        li = document.createElement("li");
            const enlace = "documentos.html";
            const nombre = "Documentos";
            li.innerHTML = `
                <a href="${enlace}">${nombre}</a>
            `;
            menu.appendChild(li);
    }
}

function comprobarSesion() {
    console.log("Comprobando sesión...");
    const usuario = localStorage.getItem("usuarioActivo");
    const rol = localStorage.getItem("rolActivo");
    if (!usuario) {
        window.location.href = "login.html";
    }
}

// ✅ Mostrar pacientes filtrados por sede
function mostrarPacientes() {
    const usuario = localStorage.getItem("usuarioActivo");
    const pacientes = JSON.parse(localStorage.getItem("pacientes")) || [];

    const lista = document.getElementById("listaPacientes");
    lista.innerHTML = "";

   cargarPacientes();
}

// ✅ Logout
function conectarLogout() {
    document.getElementById("cerrarSesionBtn").addEventListener("click", () => {
        localStorage.removeItem("usuarioActivo");
        localStorage.removeItem("rolActivo");
        window.location.href = "login.html";
    });
}

const pacientesList = document.getElementById("listaPacientes");

// ===============================
// CARGAR PACIENTES
// ===============================
window.verDatosPaciente = function (id) {
    // ✅ Guardar el paciente seleccionado
    localStorage.setItem("pacienteSeleccionado", id);

    // ✅ Redirigir a index.html
    window.location.href = "index2.html";
}

function establecerUsuario() {
    const usuarioActivo = localStorage.getItem("usuarioActivo");

    if (usuarioActivo) {
        
        // Insertar el nombre en el HTML
        document.getElementById("nombreUsuario").textContent = usuarioActivo;
    }
}
window.verVideosPaciente = function (id) {
    localStorage.setItem("pacienteSeleccionado", id);
    window.location.href = "videos.html";
}
/* ===============================
   CARGAR PACIENTES
================================ */
async function cargarPacientes() {
  let lista = document.getElementById("listaPacientes");
  const sedeId = localStorage.getItem("sedeId");
  const rol = localStorage.getItem("rolActivo");
  console.log("Sede ID del usuario activo:", sedeId); // Depuración
  console.log("Rol del usuario activo:", rol); // Depuración
  
  lista.innerHTML = "";

  const resPac = await fetch(`${firebaseConfig.databaseURL}/pacientes.json`);
  const resSed = await fetch(`${firebaseConfig.databaseURL}/sedes.json`);

  const pacientes = await resPac.json();
  const sedes = await resSed.json();
  
  if (!pacientes) return;

  for (const id in pacientes) {
    const p = pacientes[id];
    const sedeNombre = sedes?.[p.sedeId]?.nombre || "Sin sede";

    if (rol === "fisio" &&  p.sedeId === sedeId) { 
            const li = document.createElement("li");
            li.innerHTML = `
            <strong>${p.nombre}</strong> – ${sedeNombre}<br>
            <button class="icon-btn view enlace-paciente" onclick="verDatosPaciente('${id}')">📊 Datos</button>
            <button class="icon-btn view enlace-paciente" onclick="verVideosPaciente('${id}')">🎥 Videos</button>
            <button class="icon-btn view enlace-paciente" onclick="verArchivosPaciente('${id}')">📁 Archivos</button>
            <span style="font-size: 12px; color: #fff;">PIN: ${p.pin}</span>

            `;
            lista.appendChild(li);
    }else if (rol === "admin") {
            const li = document.createElement("li");
            li.innerHTML = `
            <strong>${p.nombre}</strong> – ${sedeNombre}<br>
            <button class="icon-btn view enlace-paciente" onclick="verDatosPaciente('${id}')">📊 Datos</button>
            <button class="icon-btn view enlace-paciente" onclick="verVideosPaciente('${id}')">🎥 Videos</button>
            <button class="icon-btn view enlace-paciente" onclick="verArchivosPaciente('${id}')">📁 Archivos</button>
            <span style="font-size: 12px; color: #fff;">PIN: ${p.pin}</span>
            `;
            lista.appendChild(li);
    }
  }
}


/* ============================================
   GESTIÓN DE ARCHIVOS DE PACIENTES
   Firebase Storage + Realtime Database
============================================ */

let pacienteActualArchivos = null;

// Referencias HTML
const modalArchivos = document.getElementById(
    "modalArchivosPaciente"
);

const nombrePacienteArchivos = document.getElementById(
    "nombrePacienteArchivos"
);

const listaArchivosPaciente = document.getElementById(
    "listaArchivosPaciente"
);

const inputArchivosPaciente = document.getElementById(
    "inputArchivosPaciente"
);


/* ============================================
   ABRIR MODAL
============================================ */

window.verArchivosPaciente = async function(idPaciente) {

    pacienteActualArchivos = idPaciente;

    modalArchivos.style.display = "flex";

    nombrePacienteArchivos.textContent =
        "Paciente: " + idPaciente;

    listaArchivosPaciente.textContent =
        "Cargando archivos...";

    inputArchivosPaciente.value = "";

    await cargarArchivosPaciente(idPaciente);
};


/* ============================================
   CERRAR MODAL
============================================ */

window.cerrarModalArchivos = function() {

    modalArchivos.style.display = "none";

    pacienteActualArchivos = null;

    inputArchivosPaciente.value = "";
};


/* ============================================
   CARGAR ARCHIVOS DEL PACIENTE
============================================ */

async function cargarArchivosPaciente(idPaciente) {

    listaArchivosPaciente.replaceChildren();

    const referencia = dbRef(
        database,
        `archivos_pacientes/${idPaciente}`
    );

    try {

        const snapshot = await get(referencia);

        if (!snapshot.exists()) {

            listaArchivosPaciente.textContent =
                "Este paciente todavía no tiene archivos.";

            return;
        }

        const archivos = snapshot.val();

        for (const [idArchivo, archivo] of Object.entries(archivos)) {

            crearElementoArchivo(idArchivo, archivo);

        }

    } catch (error) {

        console.error("Error cargando archivos:", error);

        listaArchivosPaciente.textContent =
            "Error al cargar los archivos.";

    }
}


/* ============================================
   CREAR ELEMENTO VISUAL DEL ARCHIVO
============================================ */

function crearElementoArchivo(idArchivo, archivo) {

    const contenedor = document.createElement("div");

    contenedor.className = "archivo-paciente-item";

    const informacion = document.createElement("div");

    informacion.className = "archivo-paciente-info";

    const nombre = document.createElement("strong");

    nombre.textContent = "📄 " + archivo.nombre;

    const fecha = document.createElement("small");

    fecha.textContent = archivo.fecha
        ? new Date(archivo.fecha).toLocaleString("es-ES")
        : "Fecha desconocida";

    informacion.append(nombre, fecha);

    const acciones = document.createElement("div");

    acciones.className = "archivo-paciente-acciones";

    // Botón descargar / visualizar
    const btnDescargar = document.createElement("button");

    btnDescargar.className = "btn-descargar-archivo";

    btnDescargar.textContent = "Ver";

    btnDescargar.onclick = async () => {

        try {

            const url = await getDownloadURL(
                storageRef(storage, archivo.ruta)
            );

            window.open(url, "_blank", "noopener,noreferrer");

        } catch (error) {

            console.error(error);

            alert("No se ha podido abrir el archivo.");

        }

    };

    // Botón eliminar
    const btnEliminar = document.createElement("button");

    btnEliminar.className = "btn-eliminar-archivo";

    btnEliminar.textContent = "Eliminar";

    btnEliminar.onclick = () => {

        eliminarArchivoPaciente(idArchivo, archivo);

    };

    acciones.append(btnDescargar, btnEliminar);

    contenedor.append(informacion, acciones);

    listaArchivosPaciente.appendChild(contenedor);
}


/* ============================================
   SUBIR ARCHIVOS
============================================ */

inputArchivosPaciente.addEventListener(
    "change",
    async function() {

        const archivos = Array.from(this.files);

        if (!pacienteActualArchivos || archivos.length === 0) {
            return;
        }

        try {

            inputArchivosPaciente.disabled = true;

            for (const archivo of archivos) {

                await subirArchivoPaciente(archivo);

            }

            alert("Archivos subidos correctamente.");

            await cargarArchivosPaciente(
                pacienteActualArchivos
            );

        } catch (error) {

            console.error("Error subiendo archivos:", error);

            alert("Se ha producido un error al subir los archivos.");

        } finally {

            inputArchivosPaciente.disabled = false;

            inputArchivosPaciente.value = "";

        }

    }
);


/* ============================================
   SUBIR UN ARCHIVO A FIREBASE
============================================ */

async function subirArchivoPaciente(archivo) {

    const idPaciente = pacienteActualArchivos;

    // Crear identificador único en Realtime Database
    const referenciaDB = push(
        dbRef(database, `archivos_pacientes/${idPaciente}`)
    );

    const idArchivo = referenciaDB.key;

    // Ruta en Firebase Storage
    const rutaArchivo =
        `pacientes/${idPaciente}/archivos/${idArchivo}_${archivo.name}`;

    const referenciaStorage = storageRef(
        storage,
        rutaArchivo
    );

    // Subir archivo
    await uploadBytes(
        referenciaStorage,
        archivo,
        {
            contentType: archivo.type || "application/octet-stream"
        }
    );

    // Obtener URL
    const url = await getDownloadURL(referenciaStorage);

    // Guardar metadatos en Realtime Database
    await set(referenciaDB, {

        id: idArchivo,

        nombre: archivo.name,

        ruta: rutaArchivo,

        url: url,

        tipo: archivo.type,

        tamaño: archivo.size,

        fecha: new Date().toISOString()

    });

}


/* ============================================
   ELIMINAR ARCHIVO
============================================ */

async function eliminarArchivoPaciente(idArchivo, archivo) {

    const confirmar = confirm(
        `¿Quieres eliminar el archivo "${archivo.nombre}"?`
    );

    if (!confirmar) {
        return;
    }

    try {

        // Eliminar de Firebase Storage
        const referenciaStorage = storageRef(
            storage,
            archivo.ruta
        );

        await deleteObject(referenciaStorage);

        // Eliminar registro de Realtime Database
        const referenciaDB = dbRef(
            database,
            `archivos_pacientes/${pacienteActualArchivos}/${idArchivo}`
        );

        await remove(referenciaDB);

        alert("Archivo eliminado correctamente.");

        await cargarArchivosPaciente(
            pacienteActualArchivos
        );

    } catch (error) {

        console.error("Error eliminando archivo:", error);

        alert(
            "No se ha podido eliminar el archivo. " +
            "Comprueba los permisos de Firebase."
        );

    }

}
