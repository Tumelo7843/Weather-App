const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const citySearch = document.getElementById("citySearch");
const cityInput = document.getElementById("cityInput");
const citySuggestions = document.getElementById("citySuggestions");
const citySuggestionStatus = document.getElementById("citySuggestionStatus");
const unitsSelect = document.getElementById("unitsSelect");
const themeToggle = document.getElementById("themeToggle");
const displayContent = document.getElementById("displayContent");
const hourlyGrid = document.getElementById("hourlyGrid");
const dailyList = document.getElementById("dailyList");
const statusEl = document.getElementById("status");

const savedLocationKey = "weather-app-location";
const savedUnitsKey = "weather-app-units";
const savedThemeKey = "weather-app-theme";
const weatherBackgrounds = {
  clearWarm: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80",
  clearMild: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1920&q=80",
  clearCold: "https://images.unsplash.com/photo-1483664852095-d6cc6870702d?auto=format&fit=crop&w=1920&q=80",
  clouds: "https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=1920&q=80",
  rain: "https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=1920&q=80",
  storm: "https://images.unsplash.com/photo-1500673922987-e212871fec22?auto=format&fit=crop&w=1920&q=80",
  snow: "https://images.unsplash.com/photo-1418985991508-e47386d96a71?auto=format&fit=crop&w=1920&q=80",
  fog: "https://images.unsplash.com/photo-1485236715568-ddc5ee6ca227?auto=format&fit=crop&w=1920&q=80"
};
let activeQuery = null;
let requestNumber = 0;
let citySuggestionTimer = null;
let citySearchRequestNumber = 0;
let suggestedCities = [];
let activeSuggestionIndex = -1;
let selectedCityCoordinates = null;

function setStatus(message = "", isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  themeToggle.textContent = isLight ? "☾ Dark" : "☀ Light";
  themeToggle.setAttribute("aria-label", `Switch to ${isLight ? "dark" : "light"} mode`);
  themeToggle.setAttribute("aria-pressed", String(isLight));
  themeToggle.title = `Switch to ${isLight ? "dark" : "light"} mode`;
  document.querySelector('meta[name="theme-color"]').content = isLight ? "#edf4fb" : "#101b32";
}

function safeText(value) {
  const element = document.createElement("span");
  element.textContent = value ?? "";
  return element.innerHTML;
}

function hideCitySuggestions() {
  citySuggestions.hidden = true;
  citySuggestionStatus.hidden = true;
  cityInput.setAttribute("aria-expanded", "false");
  cityInput.removeAttribute("aria-activedescendant");
  citySuggestions.replaceChildren();
  suggestedCities = [];
  activeSuggestionIndex = -1;
}

function dismissCitySuggestions() {
  clearTimeout(citySuggestionTimer);
  citySearchRequestNumber += 1;
  hideCitySuggestions();
}

function showCitySuggestionStatus(message) {
  citySuggestions.hidden = true;
  citySuggestions.replaceChildren();
  citySuggestionStatus.textContent = message;
  citySuggestionStatus.hidden = false;
  cityInput.setAttribute("aria-expanded", "false");
}

function renderCitySuggestions(cities) {
  suggestedCities = cities;
  activeSuggestionIndex = -1;
  citySuggestions.innerHTML = cities.map((city, index) => {
    const location = [city.state, city.country].filter(Boolean).join(", ");
    return `<button type="button" class="city-suggestion" role="option" aria-selected="false" id="city-suggestion-${index}" data-city-index="${index}" tabindex="-1"><span class="city-suggestion-name">${safeText(city.name)}</span><span class="city-suggestion-location">${safeText(location)}</span></button>`;
  }).join("");
  citySuggestions.hidden = false;
  citySuggestionStatus.hidden = true;
  cityInput.setAttribute("aria-expanded", "true");
}

function setActiveCitySuggestion(index) {
  activeSuggestionIndex = index;
  const options = citySuggestions.querySelectorAll(".city-suggestion");
  options.forEach((option, optionIndex) => {
    option.setAttribute("aria-selected", String(optionIndex === index));
  });
  if (index >= 0) {
    cityInput.setAttribute("aria-activedescendant", `city-suggestion-${index}`);
    options[index].scrollIntoView({ block: "nearest" });
  } else {
    cityInput.removeAttribute("aria-activedescendant");
  }
}

function selectCitySuggestion(index) {
  const city = suggestedCities[index];
  if (!city) return;

  cityInput.value = [city.name, city.state, city.country].filter(Boolean).join(", ");
  selectedCityCoordinates = { lat: city.lat, lon: city.lon };
  dismissCitySuggestions();
}

async function loadCitySuggestions(query, currentRequest) {
  try {
    const response = await fetch(`/cities?q=${encodeURIComponent(query)}`);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new Error("The city search returned an invalid response.");
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to search cities.");
    if (!Array.isArray(data)) throw new Error("The city search returned invalid results.");
    if (currentRequest !== citySearchRequestNumber || query !== cityInput.value.trim()) return;

    if (data.length) {
      renderCitySuggestions(data);
    } else {
      showCitySuggestionStatus("No matching cities found.");
    }
  } catch (error) {
    if (currentRequest !== citySearchRequestNumber) return;
    showCitySuggestionStatus(`${error.message || "Unable to load city suggestions."} You can still search by name.`);
  }
}

function updateCitySuggestions() {
  const query = cityInput.value.trim();
  const currentRequest = ++citySearchRequestNumber;
  clearTimeout(citySuggestionTimer);
  selectedCityCoordinates = null;

  if (query.length < 2) {
    hideCitySuggestions();
    return;
  }

  showCitySuggestionStatus("Searching cities…");
  citySuggestionTimer = setTimeout(() => loadCitySuggestions(query, currentRequest), 250);
}

function iconUrl(icon) {
  return `https://openweathermap.org/img/wn/${encodeURIComponent(icon)}@2x.png`;
}

function updateWeatherBackground(current) {
  const temperatureCelsius = unitsSelect.value === "metric"
    ? current.main.temp
    : (current.main.temp - 32) * 5 / 9;
  const weather = current.weather[0].main.toLowerCase();
  let background;

  if (weather === "clear") {
    background = temperatureCelsius >= 30
      ? weatherBackgrounds.clearWarm
      : temperatureCelsius < 10
        ? weatherBackgrounds.clearCold
        : weatherBackgrounds.clearMild;
  } else if (weather === "clouds") {
    background = weatherBackgrounds.clouds;
  } else if (weather === "rain" || weather === "drizzle") {
    background = weatherBackgrounds.rain;
  } else if (weather === "thunderstorm") {
    background = weatherBackgrounds.storm;
  } else if (weather === "snow") {
    background = weatherBackgrounds.snow;
  } else if (["mist", "smoke", "haze", "dust", "fog", "sand", "ash", "squall", "tornado"].includes(weather)) {
    background = weatherBackgrounds.fog;
  } else {
    background = temperatureCelsius >= 30
      ? weatherBackgrounds.clearWarm
      : temperatureCelsius < 10
        ? weatherBackgrounds.clearCold
        : weatherBackgrounds.clearMild;
  }

  document.body.style.setProperty("--weather-background-image", `url("${background}")`);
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

    updateWeatherBackground(data.list[0]);
    displayCurrentWeather(data);
    displayHourlyForecast(data);
    displayDailyForecast(data);
    setStatus(`Updated ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`);
    if (save) localStorage.setItem(savedLocationKey, JSON.stringify(query));
  } catch (error) {
    if (currentRequest !== requestNumber) return;
    setStatus(error.message || "Unable to load weather. Please try again.", true);
    document.body.style.removeProperty("--weather-background-image");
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
    dismissCitySuggestions();
    setStatus("Enter a city name to search.", true);
    cityInput.focus();
    return;
  }
  const query = selectedCityCoordinates || { city };
  dismissCitySuggestions();
  getWeather(query);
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
themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  applyTheme(nextTheme);
  localStorage.setItem(savedThemeKey, nextTheme);
});
cityInput.addEventListener("input", updateCitySuggestions);
cityInput.addEventListener("keydown", event => {
  if (event.key === "ArrowDown" && suggestedCities.length) {
    event.preventDefault();
    setActiveCitySuggestion(Math.min(activeSuggestionIndex + 1, suggestedCities.length - 1));
  } else if (event.key === "ArrowUp" && suggestedCities.length) {
    event.preventDefault();
    setActiveCitySuggestion(activeSuggestionIndex <= 0 ? suggestedCities.length - 1 : activeSuggestionIndex - 1);
  } else if (event.key === "Enter") {
    if (activeSuggestionIndex >= 0) {
      event.preventDefault();
      selectCitySuggestion(activeSuggestionIndex);
    } else {
      searchCity();
    }
  } else if (event.key === "Escape") {
    dismissCitySuggestions();
  }
});
citySuggestions.addEventListener("click", event => {
  const option = event.target.closest("[data-city-index]");
  if (option) selectCitySuggestion(Number(option.dataset.cityIndex));
});
document.addEventListener("click", event => {
  if (!citySearch.contains(event.target)) dismissCitySuggestions();
});
locationBtn.addEventListener("click", () => useMyLocation());
unitsSelect.addEventListener("change", () => {
  localStorage.setItem(savedUnitsKey, unitsSelect.value);
  if (activeQuery) getWeather(activeQuery, { save: false });
});

const savedUnits = localStorage.getItem(savedUnitsKey);
if (savedUnits === "imperial" || savedUnits === "metric") unitsSelect.value = savedUnits;

const savedTheme = localStorage.getItem(savedThemeKey);
applyTheme(savedTheme === "light" ? "light" : "dark");

const savedLocation = localStorage.getItem(savedLocationKey);
let restoredQuery = null;
try { restoredQuery = savedLocation ? JSON.parse(savedLocation) : null; } catch { localStorage.removeItem(savedLocationKey); }
if (restoredQuery && (restoredQuery.city || (restoredQuery.lat && restoredQuery.lon))) {
  getWeather(restoredQuery, { save: false });
} else {
  // Browsers only grant geolocation on secure origins (HTTPS or localhost).
  useMyLocation({ quiet: true });
}
