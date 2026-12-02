/**
 * Menú de navegación en mobile.
 *
 * El panel (.nav__links) está SIEMPRE en el HTML: sin JS, en mobile queda
 * oculto por CSS, y los enlaces siguen disponibles en el footer y en el
 * contenido de cada página. No hay contenido secuestrado por el script.
 *
 * Comportamiento:
 *  - El botón alterna el panel y mantiene aria-expanded en sincronía.
 *  - Al elegir un enlace el panel se cierra (si no, quedaría abierto encima
 *    de la página siguiente del historial).
 *  - Escape cierra. Un clic fuera cierra. Al pasar a desktop se resetea.
 */
(function () {
    "use strict";

    var toggle = document.querySelector(".nav__toggle");
    var panel = document.getElementById("nav-links");

    if (!toggle || !panel) {
        return;
    }

    var MOBILE_MAX = 720;

    function setOpen(open) {
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        panel.classList.toggle("is-open", open);
    }

    function close() {
        if (toggle.getAttribute("aria-expanded") === "true") {
            setOpen(false);
        }
    }

    toggle.addEventListener("click", function (event) {
        event.stopPropagation();
        setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    // Cerrar al navegar.
    panel.addEventListener("click", function (event) {
        if (event.target.closest("a")) {
            close();
        }
    });

    // Cerrar con Escape.
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            close();
        }
    });

    // Cerrar al tocar fuera del panel.
    document.addEventListener("click", function (event) {
        if (toggle.contains(event.target) || panel.contains(event.target)) {
            return;
        }
        close();
    });

    // Si el viewport crece, el panel deja de tener sentido: se resetea para
    // que al volver a mobile no aparezca abierto de arranque.
    var resizeTimer = null;
    window.addEventListener("resize", function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
            if (window.innerWidth > MOBILE_MAX) {
                close();
            }
        }, 120);
    });
})();
