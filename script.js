
"use strict";

// ==========================================
// WEATHERNOW 2.0 - INTERACTIVE WEATHER APP
// API: Open-Meteo
// ==========================================

// DOM ELEMENTS
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const locationButton = document.getElementById("locationButton");
const refreshButton = document.getElementById("refreshButton");
const message = document.getElementById("message");

const emptyState = document.getElementById("emptyState");
const skeletonState = document.getElementById("skeletonState");
const weatherContent = document.getElementById("weatherContent");
const forecastSection = document.getElementById("forecastSection");
const forecastGrid = document.getElementById("forecastGrid");

const cityName = document.getElementById("cityName");
const weatherDate = document.getElementById("weatherDate");
const weatherIcon = document.getElementById("weatherIcon");
const temperature = document.getElementById("temperature");
const temperatureUnit = document.getElementById("temperatureUnit");
const weatherDescription = document.getElementById("weatherDescription");
const feelsLike = document.getElementById("feelsLike");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");
const windDirection = document.getElementById("windDirection");
const cloudCover = document.getElementById("cloudCover");
const updatedTime = document.getElementById("updatedTime");

const celsiusButton = document.getElementById("celsiusButton");
const fahrenheitButton = document.getElementById("fahrenheitButton");
const themeButton = document.getElementById("themeButton");

const recentSection = document.getElementById("recentSection");
const recentList = document.getElementById("recentList");
const clearHistoryButton = document.getElementById("clearHistoryButton");

// APP STATE
let currentLocation = null;
let currentCoordinates = null;
let currentWeatherData = null;

let temperatureUnitValue =
    localStorage.getItem("weatherUnit") || "celsius";

let currentRequestId = 0;

const RECENT_SEARCH_KEY = "weatherNowRecentCities";
const THEME_KEY = "weatherNowTheme";

// ==========================================
// WEATHER CONDITION INFORMATION
// ==========================================

function getWeatherInfo(code, isDay = 1) {
    const conditions = {
        0: ["Clear Sky", isDay ? "☀️" : "🌙"],
        1: ["Mainly Clear", isDay ? "🌤️" : "🌙"],
        2: ["Partly Cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Foggy", "🌫️"],
        48: ["Rime Fog", "🌫️"],
        51: ["Light Drizzle", "🌦️"],
        53: ["Moderate Drizzle", "🌦️"],
        55: ["Dense Drizzle", "🌧️"],
        56: ["Freezing Drizzle", "🌧️"],
        57: ["Dense Freezing Drizzle", "🌧️"],
        61: ["Slight Rain", "🌧️"],
        63: ["Moderate Rain", "🌧️"],
        65: ["Heavy Rain", "⛈️"],
        66: ["Light Freezing Rain", "🌧️"],
        67: ["Heavy Freezing Rain", "🌧️"],
        71: ["Slight Snowfall", "🌨️"],
        73: ["Moderate Snowfall", "🌨️"],
        75: ["Heavy Snowfall", "❄️"],
        77: ["Snow Grains", "❄️"],
        80: ["Rain Showers", "🌦️"],
        81: ["Moderate Showers", "🌧️"],
        82: ["Heavy Showers", "⛈️"],
        85: ["Snow Showers", "🌨️"],
        86: ["Heavy Snow Showers", "❄️"],
        95: ["Thunderstorm", "⛈️"],
        96: ["Thunderstorm with Hail", "⛈️"],
        99: ["Heavy Thunderstorm", "⛈️"]
    };

    const result = conditions[code] || ["Unknown Weather", "🌡️"];

    return {
        description: result[0],
        icon: result[1]
    };
}

// ==========================================
// TEMPERATURE AND WIND UNITS
// ==========================================

function getTemperatureSymbol() {
    return temperatureUnitValue === "celsius" ? "°C" : "°F";
}

function getWindUnit() {
    return temperatureUnitValue === "celsius" ? "km/h" : "mph";
}

function updateUnitButtons() {
    const isCelsius = temperatureUnitValue === "celsius";

    celsiusButton.classList.toggle("active", isCelsius);
    fahrenheitButton.classList.toggle("active", !isCelsius);

    temperatureUnit.textContent = getTemperatureSymbol();
}

// ==========================================
// FETCH CITY COORDINATES
// ==========================================

async function getCityCoordinates(city) {
    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}` +
        "&count=1&language=en&format=json";

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for this city. Please try again.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please check the spelling and try again.");
    }

    return data.results[0];
}

// ==========================================
// FETCH CURRENT WEATHER AND 5-DAY FORECAST
// ==========================================

async function getWeather(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "is_day",
            "weather_code",
            "wind_speed_10m",
            "wind_direction_10m",
            "cloud_cover"
        ].join(","),
        daily: [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min"
        ].join(","),
        temperature_unit: temperatureUnitValue,
        wind_speed_unit: getWindUnit() === "km/h" ? "kmh" : "mph",
        timezone: "auto",
        forecast_days: "5"
    });

    const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params}`
    );

    if (!response.ok) {
        throw new Error("Unable to fetch weather information. Please try again.");
    }

    const data = await response.json();

    if (!data.current || !data.daily) {
        throw new Error("Weather information is currently unavailable.");
    }

    return data;
}

// ==========================================
// WIND DIRECTION
// ==========================================

function getWindDirection(degrees) {
    const directions = [
        "North", "North-East", "East", "South-East",
        "South", "South-West", "West", "North-West"
    ];

    return directions[Math.round(degrees / 45) % 8];
}

// ==========================================
// DISPLAY CURRENT WEATHER
// ==========================================

function displayWeather(location, data) {
    const current = data.current;
    const condition = getWeatherInfo(
        current.weather_code,
        current.is_day
    );

    currentLocation = location;
    currentWeatherData = data;

    const locationParts = [
        location.name,
        location.admin1,
        location.country
    ].filter(Boolean);

    cityName.textContent =
        [...new Set(locationParts)].join(", ");

    temperature.textContent =
        Math.round(current.temperature_2m);

    temperatureUnit.textContent = getTemperatureSymbol();

    feelsLike.textContent =
        `${Math.round(current.apparent_temperature)}${getTemperatureSymbol()}`;

    weatherDescription.textContent = condition.description;
    weatherIcon.textContent = condition.icon;

    humidity.textContent =
        `${current.relative_humidity_2m}%`;

    windSpeed.textContent =
        `${current.wind_speed_10m} ${getWindUnit()}`;

    windDirection.textContent =
        getWindDirection(current.wind_direction_10m);

    cloudCover.textContent =
        `${current.cloud_cover}%`;

    const date = new Date(current.time);

    weatherDate.textContent = date.toLocaleDateString(
        "en-IN",
        {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );

    updatedTime.textContent =
        `Weather data time: ${current.time.replace("T", " ")} · ${data.timezone}`;

    emptyState.hidden = true;
    skeletonState.hidden = true;
    weatherContent.hidden = false;
    forecastSection.hidden = false;

    updateUnitButtons();
    displayForecast(data.daily);
    refreshButton.disabled = false;
}

// ==========================================
// DISPLAY FIVE-DAY FORECAST
// ==========================================

function displayForecast(daily) {
    forecastGrid.innerHTML = "";

    daily.time.forEach((dateString, index) => {
        const date = new Date(`${dateString}T12:00:00`);

        const dayName = index === 0
            ? "Today"
            : date.toLocaleDateString("en-IN", {
                weekday: "short"
            });

        const condition = getWeatherInfo(
            daily.weather_code[index],
            1
        );

        const high = Math.round(daily.temperature_2m_max[index]);
        const low = Math.round(daily.temperature_2m_min[index]);

        const card = document.createElement("article");
        card.className = "forecast-card";

        const day = document.createElement("p");
        day.className = "forecast-day";
        day.textContent = dayName;

        const icon = document.createElement("span");
        icon.className = "forecast-icon";
        icon.textContent = condition.icon;

        const description = document.createElement("p");
        description.className = "forecast-description";
        description.textContent = condition.description;

        const temperatures = document.createElement("div");
        temperatures.className = "forecast-temperatures";

        const highElement = document.createElement("span");
        highElement.textContent = `${high}°`;

        const lowElement = document.createElement("span");
        lowElement.className = "forecast-low";
        lowElement.textContent = `${low}°`;

        temperatures.append(highElement, lowElement);
        card.append(day, icon, description, temperatures);
        forecastGrid.appendChild(card);
    });
}

// ==========================================
// LOADING STATE
// ==========================================

function setLoading(isLoading) {
    searchButton.disabled = isLoading;
    cityInput.disabled = isLoading;
    locationButton.disabled = isLoading;
    refreshButton.disabled = isLoading || !currentCoordinates;

    searchButton.textContent = isLoading
        ? "Loading..."
        : "Search";

    if (isLoading) {
        message.textContent = "Fetching live weather information...";
        message.className = "message loading";

        if (!currentWeatherData) {
            emptyState.hidden = true;
            weatherContent.hidden = true;
            forecastSection.hidden = true;
            skeletonState.hidden = false;
        }
    } else {
        skeletonState.hidden = true;
        cityInput.disabled = false;
        locationButton.disabled = false;
        searchButton.disabled = false;
    }
}

// ==========================================
// SAVE AND DISPLAY RECENT SEARCHES
// ==========================================

function getRecentSearches() {
    try {
        return JSON.parse(
            localStorage.getItem(RECENT_SEARCH_KEY) || "[]"
        );
    } catch {
        return [];
    }
}

function saveRecentSearch(location) {
    if (location.isCurrentLocation) return;

    const searches = getRecentSearches();

    const updated = [
        {
            name: location.name,
            latitude: location.latitude,
            longitude: location.longitude,
            country: location.country || ""
        },
        ...searches.filter(
            item => item.name.toLowerCase() !== location.name.toLowerCase()
        )
    ].slice(0, 5);

    localStorage.setItem(
        RECENT_SEARCH_KEY,
        JSON.stringify(updated)
    );

    displayRecentSearches();
}

function displayRecentSearches() {
    const searches = getRecentSearches();

    recentList.innerHTML = "";
    recentSection.hidden = searches.length === 0;

    searches.forEach(location => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "recent-chip";
        button.textContent = `📍 ${location.name}`;

        button.addEventListener("click", () => {
            cityInput.value = location.name;
            searchWeather(location.name);
        });

        recentList.appendChild(button);
    });
}

clearHistoryButton.addEventListener("click", () => {
    localStorage.removeItem(RECENT_SEARCH_KEY);
    displayRecentSearches();
});

// ==========================================
// MAIN WEATHER SEARCH
// ==========================================

async function searchWeather(city) {
    const requestId = ++currentRequestId;

    setLoading(true);
    currentCoordinates = null;

    try {
        const location = await getCityCoordinates(city);

        const data = await getWeather(
            location.latitude,
            location.longitude
        );

        if (requestId !== currentRequestId) return;

        currentCoordinates = {
            latitude: location.latitude,
            longitude: location.longitude
        };

        displayWeather(location, data);
        saveRecentSearch(location);

        message.textContent = "";
        message.className = "message";

    } catch (error) {
        if (requestId !== currentRequestId) return;

        console.error("Weather API Error:", error);

        message.textContent =
            error.message || "Something went wrong. Please try again.";

        message.className = "message";

        if (!currentWeatherData) {
            skeletonState.hidden = true;
            emptyState.hidden = false;
        }

    } finally {
        if (requestId === currentRequestId) {
            setLoading(false);
        }
    }
}

// ==========================================
// SEARCH FORM
// ==========================================

searchForm.addEventListener("submit", event => {
    event.preventDefault();

    const city = cityInput.value.trim();

    if (!city) {
        message.textContent = "Please enter a city name.";
        message.className = "message";
        return;
    }

    searchWeather(city);
});

// ==========================================
// REFRESH CURRENT WEATHER
// ==========================================

refreshButton.addEventListener("click", async () => {
    if (!currentCoordinates) return;

    const requestId = ++currentRequestId;

    setLoading(true);

    try {
        const data = await getWeather(
            currentCoordinates.latitude,
            currentCoordinates.longitude
        );

        if (requestId !== currentRequestId) return;

        displayWeather(currentLocation, data);

        message.textContent = "Weather information refreshed successfully.";
        message.className = "message loading";

    } catch (error) {
        if (requestId !== currentRequestId) return;

        message.textContent = error.message;
        message.className = "message";

    } finally {
        if (requestId === currentRequestId) {
            setLoading(false);
        }
    }
});

// ==========================================
// CELSIUS / FAHRENHEIT SWITCH
// ==========================================

async function changeTemperatureUnit(unit) {
    if (temperatureUnitValue === unit) return;

    temperatureUnitValue = unit;
    localStorage.setItem("weatherUnit", unit);

    updateUnitButtons();

    if (currentCoordinates) {
        await refreshWeatherForUnit();
    }
}

async function refreshWeatherForUnit() {
    const requestId = ++currentRequestId;

    setLoading(true);

    try {
        const data = await getWeather(
            currentCoordinates.latitude,
            currentCoordinates.longitude
        );

        if (requestId !== currentRequestId) return;

        displayWeather(currentLocation, data);

        message.textContent = "";
        message.className = "message";

    } catch (error) {
        if (requestId !== currentRequestId) return;

        message.textContent = error.message;
        message.className = "message";

    } finally {
        if (requestId === currentRequestId) {
            setLoading(false);
        }
    }
}

celsiusButton.addEventListener("click", () => {
    changeTemperatureUnit("celsius");
});

fahrenheitButton.addEventListener("click", () => {
    changeTemperatureUnit("fahrenheit");
});

// ==========================================
// CURRENT LOCATION USING GEOLOCATION
// ==========================================

locationButton.addEventListener("click", () => {
    if (!navigator.geolocation) {
        message.textContent =
            "Geolocation is not supported by your browser.";
        message.className = "message";
        return;
    }

    setLoading(true);
    message.textContent = "Finding your current location...";
    message.className = "message loading";

    navigator.geolocation.getCurrentPosition(
        async position => {
            const requestId = ++currentRequestId;

            try {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                const data = await getWeather(latitude, longitude);

                if (requestId !== currentRequestId) return;

                const location = {
                    name: "Your Location",
                    admin1: "",
                    country: "",
                    latitude,
                    longitude,
                    isCurrentLocation: true
                };

                currentCoordinates = { latitude, longitude };

                displayWeather(location, data);

                message.textContent = "";
                message.className = "message";

            } catch (error) {
                if (requestId !== currentRequestId) return;

                message.textContent = error.message;
                message.className = "message";

            } finally {
                if (requestId === currentRequestId) {
                    setLoading(false);
                }
            }
        },
        error => {
            setLoading(false);

            const messages = {
                1: "Location permission denied. Please allow location access.",
                2: "Your current location could not be determined.",
                3: "Location request timed out. Please try again."
            };

            message.textContent =
                messages[error.code] || "Unable to access your location.";

            message.className = "message";
        },
        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
        }
    );
});

// ==========================================
// DARK / LIGHT THEME
// ==========================================

function applyTheme(theme) {
    const isDark = theme === "dark";

    document.body.classList.toggle("dark-theme", isDark);
    themeButton.textContent = isDark ? "☀️" : "🌙";

    themeButton.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );
}

const savedTheme = localStorage.getItem(THEME_KEY) || "light";
applyTheme(savedTheme);

themeButton.addEventListener("click", () => {
    const newTheme = document.body.classList.contains("dark-theme")
        ? "light"
        : "dark";

    localStorage.setItem(THEME_KEY, newTheme);
    applyTheme(newTheme);
});

// ==========================================
// INITIALIZE APP
// ==========================================

updateUnitButtons();
displayRecentSearches();

console.log("WeatherNow 2.0 initialized successfully.");
console.log("API provider: Open-Meteo");
