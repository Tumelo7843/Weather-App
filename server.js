const express = require("express");
const fetch = require("node-fetch");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = process.env.API_KEY;

// Search worldwide city names while keeping the provider API key on the server.
app.get("/cities", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({ message: "Weather service is not configured. Add API_KEY to .env." });
    }

    const query = req.query.q;
    if (typeof query !== "string" || query.trim().length < 2) {
      return res.status(400).json({ message: "Enter at least two characters to search for a city." });
    }

    const params = new URLSearchParams({ q: query.trim(), limit: "5", appid: API_KEY });
    const response = await fetch(`https://api.openweathermap.org/geo/1.0/direct?${params}`);
    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("City search provider returned a non-JSON response.");
      return res.status(502).json({ message: "City search returned an invalid response. Please try again shortly." });
    }
    if (!response.ok) {
      return res.status(response.status).json({ message: data.message || "City search request failed." });
    }
    if (!Array.isArray(data) || data.some(city =>
      !city || typeof city.name !== "string" || !Number.isFinite(city.lat) || !Number.isFinite(city.lon)
    )) {
      console.error("City search provider returned invalid results.");
      return res.status(502).json({ message: "City search returned invalid results. Please try again shortly." });
    }

    res.json(data.map(city => ({
      name: city.name,
      state: typeof city.state === "string" ? city.state : "",
      country: typeof city.country === "string" ? city.country : "",
      lat: city.lat,
      lon: city.lon
    })));
  } catch (error) {
    console.error("City search failed:", error.message);
    res.status(502).json({ message: "City search is temporarily unavailable." });
  }
});

// Get weather by city name or browser-provided coordinates.
app.get("/weather", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({ message: "Weather service is not configured. Add API_KEY to .env." });
    }

    const { city, lat, lon } = req.query;
    const units = req.query.units === "imperial" ? "imperial" : "metric";
    const hasCoordinates = lat !== undefined && lon !== undefined;
    if (!hasCoordinates && (typeof city !== "string" || !city.trim())) {
      return res.status(400).json({ message: "Provide a city or latitude and longitude." });
    }
    if (hasCoordinates && (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon)) || Math.abs(Number(lat)) > 90 || Math.abs(Number(lon)) > 180)) {
      return res.status(400).json({ message: "Coordinates are invalid." });
    }

    const params = new URLSearchParams({ units, appid: API_KEY });
    if (hasCoordinates) {
      params.set("lat", String(Number(lat)));
      params.set("lon", String(Number(lon)));
    } else {
      params.set("q", city.trim());
    }
    const response = await fetch(`https://api.openweathermap.org/data/2.5/forecast?${params}`);

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("Weather provider returned a non-JSON response.");
      return res.status(502).json({ message: "Weather provider returned an invalid response. Please try again shortly." });
    }
    if (!response.ok) {
      return res.status(response.status).json({ message: data.message || "Weather service request failed." });
    }
    res.json(data);
  } catch (error) {
    console.error("Weather request failed:", error.message);
    res.status(502).json({ message: "Weather service is temporarily unavailable." });
  }
});

// Keep API routes before static files so SPA/static hosting cannot mask /weather.
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
