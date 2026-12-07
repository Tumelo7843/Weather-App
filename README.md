# Weather Now

A responsive weather app that shows the forecast for your current location or a city you search for. It uses the OpenWeatherMap 5 day forecast API and a small Express server to keep the API key out of the browser.

## Features

- Uses browser location on first visit when permission is available; otherwise loads Johannesburg as a fallback.
- Remembers the last successful location and temperature unit in this browser.
- Search weather by city name, with live worldwide city suggestions as you type.
- View current conditions, feels-like temperature, humidity, wind, pressure, the next 18 hours, and a five-day outlook.
- The page background changes to match the current forecast; clear-sky backgrounds also vary with temperature.
- Switch between Celsius and Fahrenheit.
- Toggle between light and dark themes; your choice is saved in this browser.
- Responsive layout for desktop and mobile.

## Requirements

- Node.js 18 or newer
- An OpenWeatherMap API key with access to the 5 day forecast and Geocoding API endpoints

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   API_KEY=your_openweathermap_api_key
   PORT=5000
   ```

3. Start the server:

   ```bash
   npm start
   ```

4. Open [http://localhost:5000](http://localhost:5000).

The `.env` file is local configuration and should not be committed. The app serves the frontend and weather endpoint from the same origin.

## Host the web app

This app needs a Node.js web service: the Express server serves the page and proxies requests to OpenWeatherMap. A static-only host cannot provide the `/weather` endpoint. You will need a hosting provider that supports Node.js and environment variables.

### Deploy with Render

1. Push the project to a Git repository and create a **Web Service** on [Render](https://render.com/), connected to that repository.
2. Select **Node** as the runtime, set the build command to `npm install`, and the start command to `npm start`.
3. Add an environment variable named `API_KEY` with your OpenWeatherMap API key. Do not put the key in frontend code or commit it to the repository.
4. Deploy the service and open the HTTPS URL provided by Render.

For another Node.js host, use the same start command (`npm start`) and configure `API_KEY` in its environment-variable settings. The server uses the host-provided `PORT` automatically; set it yourself only if your provider requires it. Do not deploy only the `public` folder, since that omits the weather API.

The weather-matched background photos are loaded from Unsplash, so visitors need an internet connection to see them. Geolocation requires HTTPS on deployed sites; users can still search for a city if they decline location access.

## Location access

Your browser asks for location permission on first visit. Location access works on `localhost` and secure HTTPS sites. If permission is denied or location is unavailable, the app falls back to Johannesburg on first load; you can still search for a city or select **My location** after changing browser permissions. The app stores the last successful search in local browser storage.

## API

`GET /weather?city=London&units=metric` returns the forecast for a city.

`GET /weather?lat=-26.2&lon=28.0&units=metric` returns the forecast for coordinates.

`GET /cities?q=London` returns up to five matching cities from the worldwide Geocoding API.

Supported units are `metric` and `imperial`; omitted or unrecognized values default to metric. The OpenWeatherMap API key is read from the server's `API_KEY` environment variable.
