/**
 * Motion progresivo.
 *
 * 1. Revelado al hacer scroll.
 *    La clase .js-reveal se agrega únicamente desde acá, así que si el script
 *    no carga (o el navegador no soporta IntersectionObserver) todo el
 *    contenido queda visible por defecto. Sólo se animan opacity y transform,
 *    ninguna propiedad que provoque reflow, así que no hay CLS.
 *
 * 2. Acordeón de preguntas frecuentes.
 *    <details> no se puede animar de forma nativa en todos los navegadores.
 *    Donde existe ::details-content lo hace el CSS; acá se cubre el resto
 *    midiendo la altura del panel y animando max-height con Web Animations.
 *
 * Nada de esto es necesario para leer la página: es decoración.
 */
(function () {
    "use strict";

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* ------------------------------------------------ Revelado al scroll ---- */
    var REVEAL_SELECTORS = [
        ".section > .wrap > .section__head",
        ".specs",
        ".card-grid > .card",
        ".features > .feature",
        ".highlights > .highlight",
        ".days > .day",
        ".faq details",
        ".cta-band .wrap > *",
        ".prose > *"
    ];

    var observer = null;
    // Guarda cuántos hermanos ya se revelaron, para escalonar el retardo.
    var counters = new WeakMap();

    function revealNow(node) {
        node.classList.remove("js-reveal");
        node.classList.add("is-in");
    }

    function startObserving(node) {
        if (!observer) {
            return;
        }

        var parent = node.parentElement;
        var index = counters.get(parent) || 0;
        counters.set(parent, index + 1);

        node.classList.add("js-reveal");

        if (index > 0) {
            // Tope de 5 pasos: más de 350 ms de retardo se siente lento.
            node.style.setProperty("--reveal-delay", Math.min(index, 5) * 70 + "ms");
        }

        observer.observe(node);
    }

    function scan(root) {
        var scope = root || document;
        var nodes = scope.querySelectorAll(REVEAL_SELECTORS.join(","));

        nodes.forEach(function (node) {
            // No re-marcar lo que ya se reveló o ya está en cola.
            if (node.classList.contains("js-reveal") || node.classList.contains("is-in")) {
                return;
            }
            startObserving(node);
        });
    }

    function initReveal() {
        if (reduceMotion.matches || !("IntersectionObserver" in window)) {
            return;
        }

        observer = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) {
                        return;
                    }

                    entry.target.classList.add("is-in");
                    observer.unobserve(entry.target);
                });
            },
            {
                // Dispara un poco antes de que el bloque entre en pantalla.
                rootMargin: "0px 0px -8% 0px",
                threshold: 0.05
            }
        );

        scan(document);

        // El itinerario se genera por JS después de este archivo: se observa
        // el contenedor para revelar los días en cuanto aparecen.
        var list = document.getElementById("itinerary-list");
        if (list && "MutationObserver" in window) {
            var pending = null;

            var mutationObserver = new MutationObserver(function () {
                window.clearTimeout(pending);
                pending = window.setTimeout(function () {
                    scan(list);
                }, 30);
            });

            mutationObserver.observe(list, { childList: true });
        }
    }

    /* ------------------------------------------------- Acordeón animado ---- */
    function initAccordions() {
        if (reduceMotion.matches) {
            return;
        }

        // Si el navegador ya anima ::details-content, no hay nada que hacer.
        if (window.CSS && CSS.supports && CSS.supports("selector(::details-content)")) {
            return;
        }

        document.querySelectorAll(".faq details").forEach(function (details) {
            var summary = details.querySelector("summary");
            var panel = details.querySelector(".faq__answer");

            if (!summary || !panel) {
                return;
            }

            var animation = null;

            function animateTo(open) {
                if (animation) {
                    animation.cancel();
                }

                var start = panel.offsetHeight;
                details.classList.add("is-animating");

                // Se fija el estado final antes de medir para poder animar.
                details.open = open;
                var end = open ? panel.offsetHeight : 0;

                panel.style.maxHeight = start + "px";

                animation = panel.animate(
                    [
                        { maxHeight: start + "px", opacity: open ? 0 : 1 },
                        { maxHeight: end + "px", opacity: open ? 1 : 0 }
                    ],
                    {
                        duration: 330,
                        easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
                        fill: "both"
                    }
                );

                animation.onfinish = function () {
                    panel.style.maxHeight = "";
                    details.classList.remove("is-animating");
                    animation = null;
                };
            }

            summary.addEventListener("click", function (event) {
                // Se toma el control del toggle nativo para poder animarlo.
                event.preventDefault();
                animateTo(!details.open);
            });

            // Por si el navegador emite keydown sin click sintético.
            summary.addEventListener("keydown", function (event) {
                if (event.key !== "Enter" && event.key !== " ") {
                    return;
                }

                event.preventDefault();
                animateTo(!details.open);
            });
        });
    }

    function init() {
        initReveal();
        initAccordions();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
