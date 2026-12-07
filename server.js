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
