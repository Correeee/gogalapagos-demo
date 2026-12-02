/* ==========================================================================
   Render dinámico del itinerario — 8-Day Galapagos Cruise
   Sin dependencias. El contenido también se replica en el JSON-LD del HTML,
   por lo que los buscadores no dependen de la ejecución de este script.
   ========================================================================== */

(function () {
    "use strict";

    var IMG_BASE = "../../assets/img/";
    var FALLBACK = IMG_BASE + "fallback.svg";

    /* ------------------------------------------------------------------ Datos */
    var itinerary = [
        {
            day: 1,
            title: "Baltra Arrival & Santa Cruz Highlands",
            islands: ["Baltra", "Santa Cruz"],
            text:
                "Land at Seymour Airport on Baltra and board the M/V Galapagos George with a short zodiac transfer. In the afternoon the group heads into the highlands of Santa Cruz, where giant tortoises roam freely among scalesia trees and old lava tunnels. The welcome briefing and dinner close the first day on board.",
            activities: [
                "Arrival transfer and welcome briefing",
                "Highlands excursion: giant tortoises in the wild",
                "Dry landing practice with the expedition team"
            ],
            img: "day-01-baltra-santa-cruz.webp",
            alt: "Giant tortoise grazing in the green highlands of Santa Cruz Island, Galapagos"
        },
        {
            day: 2,
            title: "Isabela: Vicente Roca Point & Urbina Bay",
            islands: ["Isabela"],
            text:
                "A zodiac ride along the cliffs of Vicente Roca Point reveals sea caves, boobies and dolphins in the cool upwelling water. After snorkelling with green turtles, the afternoon lands at Urbina Bay, where land iguanas and flightless cormorants live at the foot of Alcedo and Darwin volcanoes.",
            activities: [
                "Zodiac cruise beneath the cliffs of Vicente Roca Point",
                "Deep-water snorkelling with sea turtles",
                "Wet landing at Urbina Bay and land iguana trail"
            ],
            img: "day-02-isabela-vicente-roca.webp",
            alt: "Zodiac cruising beneath the volcanic cliffs of Vicente Roca Point on Isabela Island"
        },
        {
            day: 3,
            title: "Fernandina: Punta Espinosa & Tagus Cove",
            islands: ["Fernandina", "Isabela"],
            text:
                "Punta Espinosa holds one of the densest marine iguana colonies in the archipelago, black lava hardened under their feet. Later the ship crosses the Bolivar Channel to Tagus Cove, a natural harbour used by whalers, where a climb to the crater rim opens views over Darwin Lake.",
            activities: [
                "Marine iguana and flightless cormorant colony",
                "Snorkelling in the Bolivar Channel",
                "Tagus Cove hike and historic whaler graffiti"
            ],
            img: "day-03-fernandina-punta-espinosa.webp",
            alt: "Marine iguanas basking on black lava rock at Punta Espinosa, Fernandina Island"
        },
        {
            day: 4,
            title: "Santiago: Espumilla Beach & Buccaneer Cove",
            islands: ["Santiago"],
            text:
                "Espumilla Beach opens into a mangrove lagoon where sea turtles nest and herons hunt in the shallows. In the afternoon, Buccaneer Cove offers a sheltered anchorage of tuff cliffs, fur seals and the remains of nineteenth-century visitor inscriptions.",
            activities: [
                "Wet landing at Espumilla Beach and mangrove walk",
                "Snorkelling among fur seals at Buccaneer Cove",
                "Panga ride along the tuff cliffs"
            ],
            img: "day-04-santiago-buccaneer-cove.webp",
            alt: "Golden sand beach and mangrove lagoon at Espumilla Beach on Santiago Island"
        },
        {
            day: 5,
            title: "Bartolome & Sullivan Bay",
            islands: ["Bartolome", "Santiago"],
            text:
                "A wooden stairway climbs to the summit of Bartolome for the classic view of Pinnacle Rock, with Galapagos penguins feeding below. The afternoon walks across Sullivan Bay's young pahoehoe lava flow, a landscape that still looks freshly poured.",
            activities: [
                "Summit trail to Pinnacle Rock viewpoint",
                "Snorkelling and penguin watching at Bartolome",
                "Lava field walk at Sullivan Bay"
            ],
            img: "day-05-bartolome-pinnacle-rock.webp",
            alt: "Pinnacle Rock rising above turquoise water at Bartolome Island, Galapagos"
        },
        {
            day: 6,
            title: "North Seymour & Mosquera Islet",
            islands: ["North Seymour", "Mosquera"],
            text:
                "North Seymour is a flat, dry island packed with nesting great frigatebirds and blue-footed boobies, their courtship displays running through the morning. A short stop at Mosquera Islet adds a white-sand beach shared with a large sea lion colony.",
            activities: [
                "Frigatebird and blue-footed booby nesting trail",
                "Beach time with sea lions at Mosquera Islet",
                "Naturalist talk on island colonisation"
            ],
            img: "day-06-north-seymour-frigatebird.webp",
            alt: "Great frigatebird with inflated red throat pouch on North Seymour Island"
        },
        {
            day: 7,
            title: "Espanola: Gardner Bay & Suarez Point",
            islands: ["Espanola"],
            text:
                "Gardner Bay is a long white beach where sea lions rest between snorkelling sessions. At Suarez Point, the only waved albatross colony in the world nests from April to December, and a blowhole sprays water through a lava tube at the cliff edge.",
            activities: [
                "White-sand landing at Gardner Bay",
                "Waved albatross colony at Suarez Point",
                "Blowhole viewpoint and marine iguana cliffs"
            ],
            img: "day-07-espanola-gardner-bay.webp",
            alt: "White sand beach and sea lions at Gardner Bay on Espanola Island, Galapagos"
        },
        {
            day: 8,
            title: "Santa Cruz: Charles Darwin Research Station",
            islands: ["Santa Cruz", "Baltra"],
            text:
                "The final morning visits the Charles Darwin Research Station in Puerto Ayora, home to the giant tortoise breeding programme that helped restore several island populations. After a short transfer to Baltra, the expedition ends with the flight back to the mainland.",
            activities: [
                "Guided visit to the giant tortoise breeding centre",
                "Transfer to Seymour Airport on Baltra",
                "Departure assistance with the expedition team"
            ],
            img: "day-08-santa-cruz-charles-darwin.webp",
            alt: "Giant tortoise at the Charles Darwin Research Station in Puerto Ayora, Santa Cruz"
        }
    ];

    /* --------------------------------------------------------------- Render */
    var AMP = "\u0026";

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, AMP + "amp;")
            .replace(/</g, AMP + "lt;")
            .replace(/>/g, AMP + "gt;")
            .replace(/\u0022/g, AMP + "quot;");
    }

    function buildImage(day) {
        var src = IMG_BASE + day.img;
        return (
            '<img src="' + src + '"' +
            ' alt="' + escapeHtml(day.alt) + '"' +
            ' width="960" height="640" loading="lazy" decoding="async"' +
            ' data-fallback="' + FALLBACK + '"' +
            ' onerror="this.onerror=null;this.src=this.dataset.fallback;this.classList.add(\'is-missing\');">'
        );
    }

    function buildDay(day) {
        var islands = day.islands
            .map(function (island) {
                return "<li>" + escapeHtml(island) + "</li>";
            })
            .join("");

        var activities = day.activities
            .map(function (activity) {
                return "<li>" + escapeHtml(activity) + "</li>";
            })
            .join("");

        var padded = day.day < 10 ? "0" + day.day : String(day.day);

        return (
            '<article class="day" id="day-' + day.day + '">' +
            '<div class="day__media">' +
            buildImage(day) +
            '<span class="day__badge" aria-hidden="true">Day ' + padded + "</span>" +
            "</div>" +
            '<div class="day__body">' +
            '<h2 class="day__title">' +
            '<span class="day__num">Day ' + day.day + "</span>" +
            escapeHtml(day.title) +
            "</h2>" +
            '<ul class="day__islands" aria-label="Islands visited">' + islands + "</ul>" +
            '<p class="day__text">' + escapeHtml(day.text) + "</p>" +
            '<ul class="day__activities">' + activities + "</ul>" +
            "</div>" +
            "</article>"
        );
    }

    function mount() {
        var list = document.getElementById("itinerary-list");
        if (!list) {
            return;
        }

        list.innerHTML = itinerary.map(buildDay).join("");

        var counter = document.getElementById("day-count");
        if (counter) {
            counter.textContent = String(itinerary.length);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mount);
    } else {
        mount();
    }
})();
