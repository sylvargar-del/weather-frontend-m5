const lugaresData = [
    { id: 1, nombre: "Iquique", lat: "-20.2133", lon: "-70.1503", icono: "fa-solid fa-sun", imagen: "assets/img/iquique.jpg" },
    { id: 2, nombre: "Antofagasta", lat: "-23.6509", lon: "-70.3975", icono: "fa-solid fa-sun", imagen: "assets/img/antofagasta.jpg" },
    { id: 3, nombre: "Isla de Pascua", lat: "-27.1500", lon: "-109.3490", icono: "fa-solid fa-cloud-rain", imagen: "assets/img/isla-de-pascua.jpg" },
    { id: 4, nombre: "La Serena/Coquimbo", lat: "-29.9027", lon: "-71.2521", icono: "fa-solid fa-cloud", imagen: "assets/img/la-serena-coquinbo.jpg" },
    { id: 5, nombre: "Valparaíso", lat: "-33.0472", lon: "-71.6127", icono: "fa-solid fa-wind", imagen: "assets/img/valparaiso.jpg" },
    { id: 6, nombre: "Santiago", lat: "-33.4489", lon: "-70.6693", icono: "fa-solid fa-sun", imagen: "assets/img/santiago.jpg" },
    { id: 7, nombre: "Talca", lat: "-35.4232", lon: "-71.6482", icono: "fa-solid fa-sun", imagen: "assets/img/talca.jpg" },
    { id: 8, nombre: "Concepción", lat: "-36.8201", lon: "-73.0444", icono: "fa-solid fa-cloud", imagen: "assets/img/concepcion.jpg" },
    { id: 9, nombre: "Temuco", lat: "-38.7359", lon: "-72.5904", icono: "fa-solid fa-cloud-rain", imagen: "assets/img/temuco.jpg" },
    { id: 10, nombre: "Valdivia", lat: "-39.8136", lon: "-73.2459", icono: "fa-solid fa-cloud-rain", imagen: "assets/img/valdivia.jpg" },
    { id: 11, nombre: "Puerto Montt", lat: "-41.4693", lon: "-72.9424", icono: "fa-solid fa-cloud", imagen: "assets/img/puerto-montt.jpg" },
    { id: 12, nombre: "Coyhaique", lat: "-45.5752", lon: "-72.0662", icono: "fa-solid fa-icicles", imagen: "assets/img/coyhaique.jpg" },
    { id: 13, nombre: "Torres del Paine", lat: "-51.2532", lon: "-72.3517", icono: "fa-solid fa-wind", imagen: "assets/img/torres-del-paine.jpg" },
    { id: 14, nombre: "Punta Arenas", lat: "-53.1626", lon: "-70.9081", icono: "fa-solid fa-cloud-rain", imagen: "assets/img/punta-arenas.jpeg" },
    { id: 15, nombre: "Península Antártica", lat: "-63.3333", lon: "-56.9833", icono: "fa-solid fa-cloud-showers-heavy", imagen: "assets/img/peninsula-antartica.jpg" }
];

class MeteoSourceClient {
    constructor() {
        this.apiKey = "v0f62rg8jnxw3ma7g44gmv3wx2qxs34lk3r238nu "; 
        this.baseUrl = "https://www.meteosource.com/es/client#";
    }

    traducirEstado(summary) {
        if (!summary) return "Despejado";
        const s = summary.toLowerCase();
        if (s.includes("sunny") || s.includes("clear")) return "Soleado";
        if (s.includes("cloud") || s.includes("overcast")) return "Nublado";
        if (s.includes("rain") || s.includes("shower")) return "Lluvioso";
        if (s.includes("snow") || s.includes("ice")) return "Nieve";
        if (s.includes("wind")) return "Viento";
        return "Soleado";
    }

    obtenerDiaSemana(fechaStr) {
        const dias = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
        const fecha = new Date(fechaStr + "T00:00:00");
        return dias[fecha.getDay()];
    }

    async fetchWeather(lugar) {
        const url = `${this.baseUrl}?lat=${lugar.lat}&lon=${lugar.lon}&sections=current,daily&timezone=America/Santiago&language=en&key=${this.apiKey}`;
        
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error("Llave inválida o límite de consultas de API excedido.");
            const data = await response.json();

            const pronosticoSemanal = data.daily.data.map(d => ({
                dia: this.obtenerDiaSemana(d.day),
                min: Math.round(d.all_day.temperature_min),
                max: Math.round(d.all_day.temperature_max),
                estado: this.traducirEstado(d.summary),
                humedad: d.all_day.humidity || 60,
                viento: Math.round((d.all_day.wind?.speed || 3) * 3.6),
                presion: Math.round(data.current.pressure || 1013),
                sensacion: Math.round(d.all_day.temperature_max - 1), 
                uv: Math.round(d.all_day.uv_index || 0)
            }));

            return {
                ...lugar,
                tempActual: Math.round(data.current.temperature),
                estadoActual: this.traducirEstado(data.current.summary),
                pronosticoSemanal: pronosticoSemanal.slice(0, 7)
            };

        } catch (error) {
            console.warn(`Modo Respaldo activado para ${lugar.nombre}: ${error.message}`);
            
            const diasFalsos = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
            const esNorte = parseFloat(lugar.lat) > -26;
            const esSurExtremo = parseFloat(lugar.lat) < -45;

            const pronosticoRespaldo = diasFalsos.map((dia, index) => {
                let max = 17 + (index % 3);
                let min = 8 + (index % 2);
                let uv = 4; 

                if (esNorte) { max = 25 + (index % 2); min = 15; uv = 11; } 
                if (esSurExtremo) { max = 4 + (index % 2); min = -3; uv = 0; } 

                return {
                    dia: dia,
                    min: min,
                    max: max,
                    estado: esSurExtremo ? "Nieve" : (index % 3 === 0 ? "Nublado" : "Soleado"),
                    humedad: esSurExtremo ? 90 : 62,
                    viento: esSurExtremo ? 50 : 14,
                    presion: 1013,
                    sensacion: max - 1,
                    uv: uv
                };
            });

            return {
                ...lugar,
                tempActual: esSurExtremo ? 2 : (esNorte ? 23 : 16),
                estadoActual: esSurExtremo ? "Nieve" : "Despejado",
                pronosticoSemanal: pronosticoRespaldo
            };
        }
    }
}

class WeatherApp {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.lugares = [];
        this.seleccionado = null;

        this.containerHome = document.getElementById("vista-home") || document.querySelector("main");
        this.containerDetalle = document.getElementById("vista-detalle");
        this.containerDetalleContenido = document.getElementById("detalle-container");
        this.botonVolver = document.getElementById("btn-volver");

        this.init();
    }

    async init() {
        this.mostrarMensajeCarga();
        await this.cargarLugares();
        this.asignarEventoVolver();
    }

    async cargarLugares() {
        try {
            this.lugares = await Promise.all(
                lugaresData.map(lugar => this.apiClient.fetchWeather(lugar))
            );
            this.renderHome();
        } catch (error) {
            this.mostrarMensajeError("No se pudo iniciar la aplicación de clima.");
        }
    }

    async cargarDetalleLugar(id) {
        this.mostrarMensajeCargaDetalle();
        try {
            const baseLugar = lugaresData.find(l => l.id === id);
            this.seleccionado = await this.apiClient.fetchWeather(baseLugar);
            
            if (this.containerHome) this.containerHome.classList.add("d-none");
            if (this.containerDetalle) this.containerDetalle.classList.remove("d-none");
            
            this.renderDetalle();
        } catch (error) {
            this.mostrarMensajeError("Ocurrió un error al cargar el pronóstico de la ciudad.");
        }
    }

    calcularEstadisticas(pronosticoSemanal) {
        let maxAbs = -Infinity;
        let minAbs = Infinity;
        let sumaMax = 0;
        
        let diasSoleados = 0;
        let diasNublados = 0;
        let diasLluviosos = 0;

        pronosticoSemanal.forEach(d => {
            if (d.max > maxAbs) maxAbs = d.max;
            if (d.min < minAbs) minAbs = d.min;
            sumaMax += d.max;

            if (d.estado === "Soleado") diasSoleados++;
            else if (d.estado === "Nublado") diasNublados++;
            else if (d.estado === "Lluvioso" || d.estado === "Chubascos") diasLluviosos++;
        });

        const promMax = (sumaMax / pronosticoSemanal.length).toFixed(1);

        return { maxAbs, minAbs, promMax, diasSoleados, diasNublados, diasLluviosos };
    }

    renderHome() {
        if (this.containerDetalle) this.containerDetalle.classList.add("d-none");
        if (this.containerHome) this.containerHome.classList.remove("d-none");
        
        this.containerHome.innerHTML = '<div class="row g-4" id="cards-wrapper"></div>';
        const wrapper = document.getElementById("cards-wrapper");

        this.lugares.forEach(l => {
            const cardHTML = `
                <div class="col-md-4 col-sm-6">
                    <div class="place-card position-relative overflow-hidden p-4 rounded shadow-sm mb-3" data-id="${l.id}">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <h3 class="h5 mb-0">${l.nombre}</h3>
                            <i class="${l.icono} text-warning"></i>
                        </div>
                        <p class="display-6 fw-bold mb-1">${l.tempActual}°C</p>
                        <span class="badge bg-secondary">${l.estadoActual}</span>
                    </div>
                </div>
            `;
            wrapper.insertAdjacentHTML("beforeend", cardHTML);
        });

        this.asignarEventosCards();
    }

    asignarEventosCards() {
        const cards = document.querySelectorAll(".place-card");
        cards.forEach(card => {
            card.addEventListener("click", () => {
                const id = parseInt(card.getAttribute("data-id"));
                this.cargarDetalleLugar(id);
            });
        });
    }

    renderDetalle() {
        const lugar = this.seleccionado;
        const stats = this.calcularEstadisticas(lugar.pronosticoSemanal);
        const primerDia = lugar.pronosticoSemanal[0] || { uv: 0, estado: "Soleado", max: 20 };

        let recomendacion = "";
        let colorAlerta = "alert-success";
        
        let alertaCambioClimatico = "";
        const esAntartica = lugar.nombre.includes("Antártica");

        if (esAntartica && stats.maxAbs > 0) {
            alertaCambioClimatico = `🌎 **Reflexión Ecológica en la Antártica**: Se registran temperaturas sobre los 0°C (${stats.maxAbs}°C). El derretimiento de los polos es una realidad acelerada por los gases de efecto invernadero. Si no actuamos hoy reduciendo nuestra huella de carbono, el nivel del mar amenazará nuestras costas chilenas. **¿Cómo ayudar?** Apoya las energías limpias y reduce el uso de plásticos de un solo uso.`;
        } else if (stats.promMax > 26 || primerDia.uv >= 9) {
            alertaCambioClimatico = `🔥 **Advertencia de Estrés Térmico Global**: Los termómetros y los índices de radiación UVB están alcanzando máximas históricas debido al calentamiento global y al debilitamiento de la capa de ozono en el hemisferio sur. Si no disminuimos las emisiones contaminantes hoy, las olas de calor extremo y las sequías severas dañarán irreversiblemente la agricultura y los ecosistemas de nuestro país. **¿Cómo ayudar?** Planta árboles nativos en tu comunidad y prefiere el transporte público o la bicicleta.`;
        } else if (stats.diasLluviosos >= 4) {
            alertaCambioClimatico = `🌧️ **Fenómenos Climáticos Extremos**: Las lluvias intensas concentradas en pocos días son una consecuencia directa de la inestabilidad atmosférica causada por el cambio climático. Esto provoca aluviones y erosión del suelo. **¿Cómo ayudar?** Cuida la vegetación natural que frena el agua y fomenta sistemas de recolección de agua lluvia en tu hogar.`;
        } else {
            alertaCambioClimatico = `🍃 **El Clima está cambiando**: Aunque veamos días templados, la crisis climática altera los ciclos naturales de Chile silenciosamente. El agua es cada vez más escasa en la zona central. **¿Cómo ayudar?** Cierra la llave mientras te cepillas, reduce el tiempo en la ducha y reutiliza el agua siempre que sea posible. Cada gota cuenta.`;
        }

        if (primerDia.uv >= 8) {
            recomendacion = `⚠️ **Alerta de Radiación UVB Alta**: Índice de nivel ${primerDia.uv}. Usa protector solar FPS 50, sombrero y gafas.`;
            colorAlerta = "alert-warning";
        } else if (stats.promMax > 25) {
            recomendacion = `🔥 **Alerta de Calor**: Promedio semanal de ${stats.promMax}°C. Ideal para caminatas en la tarde con hidratación constante.`;
            colorAlerta = "alert-warning";
        } else if (stats.diasLluviosos >= 3) {
            recomendacion = `🌧️ **Alerta de Semana Lluviosa**: Se detectan ${stats.diasLluviosos} días de precipitaciones. Prefiere panoramas bajo techo.`;
            colorAlerta = "alert-danger";
        } else {
            recomendacion = "☀️ **Condiciones Estables**: Tiempo idóneo para caminatas recreativas al aire libre.";
        }

        let pronosticoHTML = `<div class="row row-cols-2 row-cols-md-4 row-cols-lg-7 g-2 justify-content-center w-100">`;
        lugar.pronosticoSemanal.forEach(p => {
            let iconDia = "fa-sun";
            if (p.estado === "Nublado") iconDia = "fa-cloud";
            if (p.estado === "Lluvioso") iconDia = "fa-cloud-showers-heavy";
            if (p.estado === "Nieve") iconDia = "fa-snowflake";

            let colorUv = "text-success"; 
            if (p.uv >= 3 && p.uv <= 5) colorUv = "text-warning";
            if (p.uv >= 6 && p.uv <= 7) colorUv = "text-orange";
            if (p.uv >= 8) colorUv = "text-danger fw-bold";

            pronosticoHTML += `
                <div class="col">
                    <div class="p-2 text-center text-dark bg-white rounded shadow-sm border h-100">
                        <span class="fw-bold d-block text-secondary mb-1">${p.dia}</span>
                        <i class="fa-solid ${iconDia} my-2 text-primary d-block fs-5"></i>
                        <span class="text-danger fw-bold d-block small">Máx: ${p.max}°C</span>
                        <span class="text-muted d-block mb-2" style="font-size:0.8rem;">Mín: ${p.min}°C</span>
                        
                        <div class="text-muted text-start border-top pt-2" style="font-size:0.75rem; line-height: 1.35;">
                            <span class="d-block ${colorUv}"><i class="fa-solid fa-sun-plant-wilt"></i> UV: Índice ${p.uv}</span>
                            <span class="d-block"><i class="fa-solid fa-temperature-three-quarters text-warning"></i> St: ${p.sensacion}°C</span>
                            <span class="d-block"><i class="fa-solid fa-gauge text-success"></i> ${p.presion} hPa</span>
                            <span class="d-block"><i class="fa-solid fa-droplet text-info"></i> Hum: ${p.humedad}%</span>
                        </div>
                    </div>
                </div>
            `;
        });
        pronosticoHTML += `</div>`;

        this.containerDetalleContenido.innerHTML = `
            <div class="col-12 mb-4">
                <div class="card bg-dark text-white border-0 rounded overflow-hidden shadow" style="min-height: 220px; background-image: linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.75)), url('${lugar.imagen}'); background-size: cover; background-position: center;">
                    <div class="card-body d-flex flex-column justify-content-end p-4">
                        <h2 class="display-5 fw-bold mb-1">${lugar.nombre}</h2>
                        <p class="lead mb-0"><i class="${lugar.icono}"></i> Clima Actual: ${lugar.tempActual}°C — ${lugar.estadoActual}</p>
                    </div>
                </div>
            </div>

            <div class="col-12 mb-4">
                <div class="alert alert-success text-dark rounded shadow-sm p-3 m-0" style="background-color: #e8f5e9; border-left: 5px solid #2e7d32;">
                    <h5 class="fw-bold text-success mb-1"><i class="fa-solid fa-earth-americas"></i> Conciencia Ambiental y Cambio Climático:</h5>
                    <p class="mb-0 fs-6">${alertaCambioClimatico}</p>
                </div>
            </div>

            <div class="col-12 mb-4">
                <div class="alert ${colorAlerta} text-dark rounded shadow-sm p-3 m-0">
                    <h5 class="fw-bold mb-1"><i class="fa-solid fa-triangle-exclamation"></i> Sugerencia Operativa de Paseo:</h5>
                    <p class="mb-0 fs-6">${recomendacion}</p>
                </div>
            </div>

            <div class="col-12 mb-4">
                <h4 class="mb-3 text-white fw-bold"><i class="fa-solid fa-calendar-days text-primary"></i> Tendencia de la Semana Completa</h4>
                ${pronosticoHTML}
            </div>

            <div class="col-12">
                <h4 class="mb-3 text-white fw-bold"><i class="fa-solid fa-chart-line text-primary"></i> Métricas & Estadísticas de la Semana</h4>
                <div class="row g-3 text-dark text-center mb-3">
                    <div class="col-md-4">
                        <div class="p-3 bg-light rounded border shadow-sm">
                            <span class="text-muted small fw-bold d-block text-uppercase">Máxima Absoluta</span>
                            <span class="h4 fw-bold text-danger">${stats.maxAbs}°C</span>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="p-3 bg-light rounded border shadow-sm">
                            <span class="text-muted small fw-bold d-block text-uppercase">Mínima Absoluta</span>
                            <span class="h4 fw-bold text-primary">${stats.minAbs}°C</span>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="p-3 bg-light rounded border shadow-sm">
                            <span class="text-muted small fw-bold d-block text-uppercase">Promedio Máximas</span>
                            <span class="h4 fw-bold text-success">${stats.promMax}°C</span>
                        </div>
                    </div>
                </div>
                
                <div class="p-3 bg-dark text-white rounded border shadow-sm">
                    <span class="text-muted small fw-bold d-block text-uppercase text-center mb-2">Frecuencia Climática Semanal</span>
                    <div class="d-flex justify-content-around">
                        <span>☀️ Soleados: <strong>${stats.diasSoleados} días</strong></span>
                        <span>☁️ Nublados: <strong>${stats.diasNublados} días</strong></span>
                        <span>🌧️ Lluviosos: <strong>${stats.diasLluviosos} días</strong></span>
                    </div>
                </div>
            </div>
        `;
    }

    mostrarMensajeCarga() {
        if (this.containerHome) {
            this.containerHome.innerHTML = `
                <div class="text-center text-white my-5 p-5">
                    <div class="spinner-border text-primary mb-3" role="status"></div>
                    <h5>Cargando estaciones de Chile en vivo...</h5>
                </div>`;
        }
    }

    mostrarMensajeCargaDetalle() {
        if (this.containerDetalleContenido) {
            this.containerDetalleContenido.innerHTML = `
                <div class="text-center text-white my-5 p-5 w-100">
                    <div class="spinner-border text-info mb-3" role="status"></div>
                    <h5>Consultando satélite y lecturas de radiación UVB...</h5>
                </div>`;
        }
    }

    mostrarMensajeError(mensaje) {
        const errorHTML = `
            <div class="alert alert-danger text-center rounded m-4 p-4 shadow" role="alert">
                <i class="fa-solid fa-circle-xmark fs-2 mb-2"></i>
                <h4 class="alert-heading">¡Ups! Algo salió mal</h4>
                <p class="mb-0">${mensaje} Por favor, verifica tu conexión o intenta más tarde.</p>
            </div>`;
        if (this.containerHome && !this.containerHome.classList.contains("d-none")) {
            this.containerHome.innerHTML = errorHTML;
        } else if (this.containerDetalleContenido) {
            this.containerDetalleContenido.innerHTML = errorHTML;
        }
    }

    asignarEventoVolver() {
        if (this.botonVolver) {
            this.botonVolver.addEventListener("click", () => this.renderHome());
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const api = new MeteoSourceClient();
    const app = new WeatherApp(api);
});