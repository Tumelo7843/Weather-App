const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const cityInput = document.getElementById("cityInput");
const unitsSelect = document.getElementById("unitsSelect");
const displayContent = document.getElementById("displayContent");
const hourlyGrid = document.getElementById("hourlyGrid");
const dailyList = document.getElementById("dailyList");
const statusEl = document.getElementById("status");

const savedLocationKey = "weather-app-location";
const savedUnitsKey = "weather-app-units";
let activeQuery = null;
let requestNumber = 0;

function setStatus(message = "", isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

function safeText(value) {
  const element = document.createElement("span");
  element.textContent = value ?? "";
  return element.innerHTML;
}

function iconUrl(icon) {
  return `https://openweathermap.org/img/wn/${encodeURIComponent(icon)}@2x.png`;
}

async function getWeather(query, { save = true } = {}) {
  const currentRequest = ++requestNumber;
  activeQuery = query;
  searchBtn.disabled = true;
  locationBtn.disabled = true;
  setStatus("Loading weather…");

  try {
    const params = new URLSearchParams({ ...query, units: unitsSelect.value });
    const response = await fetch(`/weather?${params}`);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new Error("The weather API returned a web page instead of weather data. Restart the app with `npm start` and open http://localhost:5000.");
    }
    const data = await response.json();
    if (!response.ok || data.cod && Number(data.cod) !== 200) {
      throw new Error(data.message || "Couldn't find weather for that location.");
    }
    if (!Array.isArray(data.list) || !data.list.length) throw new Error("Weather data is unavailable right now.");
    if (currentRequest !== requestNumber) return;

    displayCurrentWeather(data);
    displayHourlyForecast(data);
    displayDailyForecast(data);
    setStatus(`Updated ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`);
    if (save) localStorage.setItem(savedLocationKey, JSON.stringify(query));
  } catch (error) {
    if (currentRequest !== requestNumber) return;
    setStatus(error.message || "Unable to load weather. Please try again.", true);
    displayContent.innerHTML = "";
    hourlyGrid.innerHTML = '<div class="empty">Try another city or check your connection.</div>';
    dailyList.innerHTML = "";
  } finally {
    if (currentRequest === requestNumber) {
      searchBtn.disabled = false;
      locationBtn.disabled = false;
    }
  }
}

function displayCurrentWeather(data) {
  const current = data.list[0];
  const units = unitsSelect.value === "metric" ? "°C" : "°F";
  const windUnits = unitsSelect.value === "metric" ? "m/s" : "mph";
  const area = [data.city.name, data.city.country].filter(Boolean).join(", ");
  displayContent.innerHTML = `
    <article class="current panel">
      <div><p class="place">${safeText(area)}</p><h2>Current weather</h2><p class="description">${safeText(current.weather[0].description)}</p></div>
      <div class="temp-line"><img src="${iconUrl(current.weather[0].icon)}" alt="${safeText(current.weather[0].description)}" /><span class="temperature">${Math.round(current.main.temp)}°</span></div>
      <div class="details">
        <span>Feels like <strong>${Math.round(current.main.feels_like)}${units}</strong></span>
        <span>Humidity <strong>${current.main.humidity}%</strong></span>
        <span>Wind <strong>${current.wind.speed} ${windUnits}</strong></span>
        <span>Pressure <strong>${current.main.pressure} hPa</strong></span>
      </div>
    </article>`;
}

function displayHourlyForecast(data) {
  const units = unitsSelect.value === "metric" ? "°C" : "°F";
  hourlyGrid.innerHTML = data.list.slice(0, 6).map((item, index) => {
    const date = new Date(item.dt * 1000);
    const time = index === 0 ? "Now" : date.toLocaleTimeString([], { hour: "numeric" });
    return `<div class="hourly"><p>${time}</p><img src="${iconUrl(item.weather[0].icon)}" alt="${safeText(item.weather[0].description)}" /><p><strong>${Math.round(item.main.temp)}${units}</strong></p></div>`;
  }).join("");
}

function displayDailyForecast(data) {
  const units = unitsSelect.value === "metric" ? "°C" : "°F";
  const days = new Map();
  data.list.forEach(item => {
    const key = item.dt_txt.slice(0, 10);
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(item);
  });
  const entries = [...days.entries()].slice(0, 5);
  dailyList.innerHTML = entries.map(([key, items], index) => {
    const midday = items.find(item => item.dt_txt.includes("12:00:00")) || items[Math.floor(items.length / 2)];
    const temps = items.map(item => item.main.temp);
    const day = index === 0 ? "Today" : new Date(`${key}T12:00:00`).toLocaleDateString([], { weekday: "long" });
    return `<div class="daily"><p>${day}</p><img src="${iconUrl(midday.weather[0].icon)}" alt="${safeText(midday.weather[0].description)}" /><p>${safeText(midday.weather[0].description)}</p><p class="range">${Math.round(Math.max(...temps))}° / ${Math.round(Math.min(...temps))}${units}</p></div>`;
  }).join("");
}

function searchCity() {
  const city = cityInput.value.trim();
  if (!city) {
    setStatus("Enter a city name to search.", true);
    cityInput.focus();
    return;
  }
  getWeather({ city });
}

function useMyLocation({ quiet = false } = {}) {
  if (!navigator.geolocation) {
    setStatus("This browser doesn't support location. Search for a city instead.", true);
    return;
  }
  locationBtn.disabled = true;
  setStatus("Finding your location…");
  navigator.geolocation.getCurrentPosition(
    position => getWeather({ lat: position.coords.latitude, lon: position.coords.longitude }),
    error => {
      locationBtn.disabled = false;
      const message = error.code === error.PERMISSION_DENIED
        ? "Location permission was denied. Search for a city or enable location access."
        : error.code === error.TIMEOUT
          ? "Location request timed out. Search for a city or try again."
          : "Couldn't determine your location. Search for a city instead.";
      setStatus(message, !quiet);
      if (quiet) getWeather({ city: "Johannesburg" }, { save: false });
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
  );
}

searchBtn.addEventListener("click", searchCity);
cityInput.addEventListener("keydown", event => { if (event.key === "Enter") searchCity(); });
locationBtn.addEventListener("click", () => useMyLocation());
unitsSelect.addEventListener("change", () => {
  localStorage.setItem(savedUnitsKey, unitsSelect.value);
  if (activeQuery) getWeather(activeQuery, { save: false });
});

const savedUnits = localStorage.getItem(savedUnitsKey);
if (savedUnits === "imperial" || savedUnits === "metric") unitsSelect.value = savedUnits;

const savedLocation = localStorage.getItem(savedLocationKey);
let restoredQuery = null;
try { restoredQuery = savedLocation ? JSON.parse(savedLocation) : null; } catch { localStorage.removeItem(savedLocationKey); }
if (restoredQuery && (restoredQuery.city || (restoredQuery.lat && restoredQuery.lon))) {
  getWeather(restoredQuery, { save: false });
} else {
  // Browsers only grant geolocation on secure origins (HTTPS or localhost).
  useMyLocation({ quiet: true });
}
