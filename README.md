# Weather Now

A responsive weather app that shows the forecast for your current location or a city you search for. It uses the OpenWeatherMap 5 day forecast API and a small Express server to keep the API key out of the browser.

## Features

- Uses browser location on first visit when permission is available; otherwise loads Johannesburg as a fallback.
- Remembers the last successful location and temperature unit in this browser.
- Search weather by city name.
- View current conditions, feels-like temperature, humidity, wind, pressure, the next 18 hours, and a five-day outlook.
- Switch between Celsius and Fahrenheit.
- Responsive layout for desktop and mobile.

## Requirements

- Node.js 18 or newer
- An OpenWeatherMap API key with access to the 5 day forecast endpoint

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

## Location access

Your browser asks for location permission on first visit. Location access works on `localhost` and secure HTTPS sites. If permission is denied or location is unavailable, the app falls back to Johannesburg on first load; you can still search for a city or select **My location** after changing browser permissions. The app stores the last successful search in local browser storage.

## API

`GET /weather?city=London&units=metric` returns the forecast for a city.

`GET /weather?lat=-26.2&lon=28.0&units=metric` returns the forecast for coordinates.

Supported units are `metric` and `imperial`; omitted or unrecognized values default to metric. The OpenWeatherMap API key is read from the server's `API_KEY` environment variable.
