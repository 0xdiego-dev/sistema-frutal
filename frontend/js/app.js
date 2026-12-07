document.addEventListener("DOMContentLoaded", () => {
    const loginSection = document.getElementById("loginSection");
    const crudSection = document.getElementById("crudSection");
    const loginForm = document.getElementById("loginForm");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const loginMsg = document.getElementById("loginMsg");
    const btnLogout = document.getElementById("btnLogout");
    const catalogoGrid = document.getElementById("catalogoGrid");
    const listaSeleccionadas = document.getElementById("listaSeleccionadas");
    const contadorTexto = document.getElementById("contadorTexto");
    const crudMsg = document.getElementById("crudMsg");
    const modalConsumo = document.getElementById("modalConsumo");
    const modalBody = document.getElementById("modalBody");
    const btnCerrarModal = document.getElementById("btnCerrarModal");
    const closeModalButton = document.querySelector(".close-modal");
    const apiUrl = "http://127.0.0.1:8005";

    let catalogo = [];
    let seleccionActual = [];

    if (localStorage.getItem("token_classic")) {
        mostrarCrud();
    } else {
        mostrarLogin();
    }

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const username = usernameInput.value.trim();
        const password = passwordInput.value.trim();

        try {
            const response = await fetch(`${apiUrl}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });
            const data = await response.json();

            if (!response.ok) {
                mostrarMensaje(loginMsg, data.detail || "No se pudo iniciar sesión.");
                return;
            }

            localStorage.setItem("token_classic", data.access_token);
            mostrarCrud();
        } catch (error) {
            mostrarMensaje(loginMsg, "Error de conexión al iniciar sesión.");
        }
    });

    btnLogout.addEventListener("click", () => {
        localStorage.removeItem("token_classic");
        modalConsumo.classList.add("hidden");
        mostrarLogin();
    });

    function mostrarLogin() {
        loginSection.classList.remove("hidden");
        crudSection.classList.add("hidden");
        loginForm.reset();
    }

    function mostrarCrud() {
        loginSection.classList.add("hidden");
        crudSection.classList.remove("hidden");
        cargarCatalogo();
    }

    async function cargarCatalogo() {
        try {
            const response = await fetch(`${apiUrl}/catalogo`);
            if (!response.ok) throw new Error("No se pudo consultar el catálogo.");
            catalogo = await response.json();
            await cargarSeleccion();
        } catch (error) {
            mostrarMensaje(crudMsg, "Error al cargar el catálogo de frutas.");
        }
    }

    async function cargarSeleccion() {
        try {
            const response = await fetch(`${apiUrl}/seleccion`);
            if (!response.ok) throw new Error("No se pudo consultar la selección.");
            seleccionActual = await response.json();
            renderizarCatalogo();
            renderizarSeleccion(seleccionActual);
            if (seleccionActual.length === 4) abrirModalResumen(seleccionActual);
        } catch (error) {
            mostrarMensaje(crudMsg, "Error al cargar la selección actual.");
        }
    }

    function renderizarCatalogo() {
        catalogoGrid.replaceChildren();
        const idsSeleccionados = seleccionActual.map((fruta) => fruta.id);

        catalogo.forEach((fruta) => {
            const boton = document.createElement("button");
            const nombre = document.createElement("strong");
            const detalle = document.createElement("span");
            const seleccionada = idsSeleccionados.includes(fruta.id);
            boton.type = "button";
            boton.className = "fruta-retro-btn";
            boton.disabled = seleccionada || seleccionActual.length >= 4;
            nombre.textContent = `${seleccionada ? "✓ " : ""}${fruta.nombre}`;
            detalle.textContent = `${fruta.vitamina} · ${fruta.calorias} kcal`;
            boton.append(nombre, detalle);
            if (!boton.disabled) boton.addEventListener("click", () => seleccionarFruta(fruta.id));
            catalogoGrid.appendChild(boton);
        });
    }

    async function seleccionarFruta(frutaId) {
        try {
            const response = await fetch(`${apiUrl}/seleccion`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fruta_id: frutaId })
            });
            const data = await response.json();

            if (!response.ok) {
                mostrarMensaje(crudMsg, data.detail || "No se pudo añadir la fruta.");
                return;
            }

            seleccionActual = data.seleccion;
            renderizarCatalogo();
            renderizarSeleccion(seleccionActual);
            mostrarMensaje(crudMsg, data.mensaje);
            if (data.completado) abrirModalResumen(seleccionActual);
        } catch (error) {
            mostrarMensaje(crudMsg, "Error de conexión al agregar la fruta.");
        }
    }

    function renderizarSeleccion(seleccion) {
        listaSeleccionadas.replaceChildren();
        contadorTexto.textContent = `Seleccione exactamente 4 frutas (${seleccion.length}/4)`;

        if (seleccion.length === 0) {
            const itemVacio = document.createElement("li");
            itemVacio.className = "retro-item";
            itemVacio.textContent = "Aún no hay frutas en la ensalada.";
            listaSeleccionadas.appendChild(itemVacio);
            return;
        }

        seleccion.forEach((fruta, posicion) => {
            const item = document.createElement("li");
            const texto = document.createElement("span");
            const acciones = document.createElement("div");
            const cambiar = document.createElement("button");
            const eliminar = document.createElement("button");

            item.className = "retro-item";
            texto.textContent = `${posicion + 1}. ${fruta.nombre} — ${fruta.vitamina}, ${fruta.calorias} kcal`;
            acciones.className = "retro-item-actions";
            cambiar.type = "button";
            cambiar.className = "retro-button";
            cambiar.textContent = "Cambiar";
            cambiar.addEventListener("click", () => window.cambiarFruta(posicion));
            eliminar.type = "button";
            eliminar.className = "retro-button";
            eliminar.textContent = "Eliminar";
            eliminar.addEventListener("click", () => window.eliminarFruta(posicion));
            acciones.append(cambiar, eliminar);
            item.append(texto, acciones);
            listaSeleccionadas.appendChild(item);
        });
    }

    window.cambiarFruta = async function(posicion) {
        const opciones = catalogo
            .filter((fruta) => !seleccionActual.some((actual, index) => actual.id === fruta.id && index !== posicion))
            .map((fruta) => `${fruta.id}: ${fruta.nombre} (${fruta.vitamina}, ${fruta.calorias} kcal)`)
            .join("\n");
        const entrada = prompt(`Escriba el ID de la fruta nueva:\n${opciones}`);
        if (entrada === null || entrada.trim() === "") return;
        const frutaId = Number(entrada);
        if (!Number.isInteger(frutaId)) {
            mostrarMensaje(crudMsg, "Ingrese un ID de fruta válido.");
            return;
        }

        try {
            const response = await fetch(`${apiUrl}/seleccion/${posicion}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fruta_id: frutaId })
            });
            const data = await response.json();
            if (!response.ok) {
                mostrarMensaje(crudMsg, data.detail || "No se pudo cambiar la fruta.");
                return;
            }
            seleccionActual = data.seleccion;
            renderizarCatalogo();
            renderizarSeleccion(seleccionActual);
            if (seleccionActual.length === 4) abrirModalResumen(seleccionActual);
        } catch (error) {
            mostrarMensaje(crudMsg, "Error de conexión al cambiar la fruta.");
        }
    };

    window.eliminarFruta = async function(posicion) {
        try {
            const response = await fetch(`${apiUrl}/seleccion/${posicion}`, { method: "DELETE" });
            const data = await response.json();
            if (!response.ok) {
                mostrarMensaje(crudMsg, data.detail || "No se pudo eliminar la fruta.");
                return;
            }
            seleccionActual = data.seleccion;
            renderizarCatalogo();
            renderizarSeleccion(seleccionActual);
            modalConsumo.classList.add("hidden");
        } catch (error) {
            mostrarMensaje(crudMsg, "Error de conexión al eliminar la fruta.");
        }
    };

    function abrirModalResumen(seleccion) {
        modalBody.replaceChildren();
        const totalCalorias = seleccion.reduce((total, fruta) => total + fruta.calorias, 0);
        const vitaminas = [...new Set(seleccion.map((fruta) => fruta.vitamina))];

        seleccion.forEach((fruta) => {
            const tarjeta = document.createElement("div");
            tarjeta.className = "nutrition-card";
            tarjeta.textContent = `${fruta.nombre}: ${fruta.calorias} kcal · ${fruta.vitamina}`;
            modalBody.appendChild(tarjeta);
        });

        const total = document.createElement("div");
        total.className = "nutrition-total";
        total.textContent = `Total aproximado: ${totalCalorias} kcal | Vitaminas combinadas: ${vitaminas.join(", ")}`;
        modalBody.appendChild(total);
        modalConsumo.classList.remove("hidden");
    }

    function cerrarModal() {
        modalConsumo.classList.add("hidden");
    }

    btnCerrarModal.addEventListener("click", cerrarModal);
    closeModalButton.addEventListener("click", cerrarModal);

    function mostrarMensaje(elemento, texto) {
        elemento.textContent = texto;
        elemento.classList.remove("hidden");
        window.setTimeout(() => elemento.classList.add("hidden"), 3500);
    }
});
