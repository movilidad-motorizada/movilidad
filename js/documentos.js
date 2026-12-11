import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import { getStorage, ref, getDownloadURL } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-storage.js';

const firebaseConfig = {
    apiKey: 'AIzaSyC20jpdPCx52Vy4SO4LgKU80yHKuY0UjP0',
    authDomain: 'proyecto-movilidad-18726.firebaseapp.com',
    databaseURL: 'https://proyecto-movilidad-18726-default-rtdb.europe-west1.firebasedatabase.app',
    projectId: 'proyecto-movilidad-18726',
    storageBucket: 'proyecto-movilidad-18726.firebasestorage.app',
    messagingSenderId: '34987173441',
    appId: '1:34987173441:web:af77fb5128d91386f308c0',
    measurementId: 'G-7L0QN1MVCQ'
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const storage = getStorage(app);
const carpeta = 'documentos_generales/';

const documentos = [
    'DOCUMENTO DE COMPROMISO DE COLABORACIÓN EQUIPO AT CENTRO BASE-CDIAT.docx',
    'DOCUMENTO DE COMPROMISO DE LA FAMILIA.docx',
    'DOCUMENTO DE DEVOLUCIÓN DEL DISPOSITIVO.docx',
    'PROTOCOLO INDIVIDUALIZADO DE ENTRENAMIENTO.docx'
];

async function cargarDocumentos() {
    const lista = document.getElementById('listaDocumentos');
    if (!lista) {
        console.error('No existe el elemento #listaDocumentos en el HTML.');
        return;
    }
    lista.replaceChildren();

    for (const nombre of documentos) {
        const li = document.createElement('li');
        li.className = 'documento-card';
        const enlace = document.createElement('a');
        enlace.textContent = '📄 ' + nombre.replace(/\.docx$/i, '');
        enlace.href = '#';
        enlace.setAttribute('aria-label', 'Descargar ' + nombre);
        li.appendChild(enlace);
        lista.appendChild(li);

        try {
            const url = await getDownloadURL(ref(storage, carpeta + nombre));
            enlace.href = url;
            enlace.addEventListener("click", function (evento) {

                evento.preventDefault();

                window.location.href = url;

            });
        } catch (error) {
            console.error('No se pudo obtener la URL de ' + nombre, error);
            enlace.removeAttribute('href');
            enlace.textContent += ' (no disponible)';
        }
    }
}

cargarDocumentos();

const listaEnlaces = ["sedes.html", "pacientes.html", "gestion.html", "documentos.html"];
const nombreEnlaces = ["Sedes", "Pacientes", "Gestión", "Documentos"];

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
            const enlace = "indexUsuario.html";
            const nombre = "Datos pacientes";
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

// ✅ Logout
function conectarLogout() {
    document.getElementById("cerrarSesionBtn").addEventListener("click", () => {
        localStorage.removeItem("usuarioActivo");
        localStorage.removeItem("rolActivo");
        window.location.href = "login.html";
    });
}

function establecerUsuario() {
    const usuarioActivo = localStorage.getItem("usuarioActivo");

    if (usuarioActivo) {
        
        // Insertar el nombre en el HTML
        document.getElementById("nombreUsuario").textContent = usuarioActivo;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    comprobarSesion();
    conectarLogout();
    agregarOpcionesAdmin();
    establecerUsuario();
});