// API Key - Replace with your OpenWeatherMap API key
const API_KEY = "12d8ef974dfb5c9625d231959fc3ed97";
const API_URL = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast";

// DOM Elements
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const loading = document.getElementById("loading");
const error = document.getElementById("error");
const weatherData = document.getElementById("weatherData");

// Weather icons mapping
const weatherIcons = {
  Clear: "☀️",
  Clouds: "☁️",
  Rain: "🌧️",
  Drizzle: "🌦️",
  Thunderstorm: "⛈️",
  Snow: "❄️",
  Mist: "🌫️",
  Smoke: "🌫️",
  Haze: "🌫️",
  Fog: "🌫️",
};

// Get weather by coordinates
async function getWeatherByCoords(lat, lon) {
  try {
    loading.style.display = "block";
    error.style.display = "none";
    weatherData.style.display = "none";

    const response = await fetch(
      `${API_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
    );

    if (!response.ok) {
      throw new Error("Unable to get weather for your location");
    }

    const data = await response.json();
    displayWeather(data, `${data.name} (Your Current Location)`);
  } catch (err) {
    error.textContent = err.message;
    error.style.display = "block";
  } finally {
    loading.style.display = "none";
  }
}

// Get current location
function getCurrentLocation() {
  if (navigator.geolocation) {
    loading.style.display = "block";
    navigator.geolocation.getCurrentPosition(
      (position) => {
        getWeatherByCoords(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        loading.style.display = "none";
        document.getElementById("error").textContent = "Location access denied. Please search manually.";
        document.getElementById("error").style.display = "block";
      }
    );
  } else {
    document.getElementById("error").textContent = "Geolocation not supported by this browser.";
    document.getElementById("error").style.display = "block";
  }
}

// Fetch weather data with comprehensive search methods
async function getWeather(location) {
  try {
    loading.style.display = "block";
    error.style.display = "none";
    weatherData.style.display = "none";

    // Test API key first with a simple request
    const testUrl = `${API_URL}?q=Delhi&appid=${API_KEY}&units=metric`;
    const testResponse = await fetch(testUrl);
    
    if (testResponse.status === 401) {
      throw new Error("Invalid API key. Please get a new key from openweathermap.org");
    }

    // Comprehensive search methods
    const searchMethods = [
      `${API_URL}?q=${location}&appid=${API_KEY}&units=metric`,
      `${API_URL}?q=${location},IN&appid=${API_KEY}&units=metric`,
      `${API_URL}?q=${location},India&appid=${API_KEY}&units=metric`,
      `${API_URL}?q=Chennai,IN&appid=${API_KEY}&units=metric`,
      `${API_URL}?q=Bangalore,IN&appid=${API_KEY}&units=metric`,
      `${API_URL}?q=Hyderabad,IN&appid=${API_KEY}&units=metric`
    ];

    let data = null;
    let foundLocation = location;
    
    for (const url of searchMethods) {
      try {
        const response = await fetch(url);
        if (response.ok) {
          data = await response.json();
          if (url.includes('Chennai') || url.includes('Bangalore') || url.includes('Hyderabad')) {
            foundLocation = `${data.name} (fallback city - ${location} not in database)`;
          }
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!data) {
      throw new Error(`API issue or network problem. Check your internet connection.`);
    }

    displayWeather(data, foundLocation);
  } catch (err) {
    error.textContent = err.message;
    error.style.display = "block";
  } finally {
    loading.style.display = "none";
  }
}

// Display weather data
function displayWeather(data, customLocation = null) {
  const { name, sys, main, weather, wind } = data;

  document.getElementById("weatherIcon").textContent =
    weatherIcons[weather[0].main] || "🌤️";
  document.getElementById("cityName").textContent = 
    customLocation || `${name}, ${sys.country}`;
  document.getElementById("temperature").textContent =
    `${Math.round(main.temp)}°C`;
  document.getElementById("condition").textContent = weather[0].description;
  document.getElementById("humidity").textContent = `${main.humidity}%`;
  document.getElementById("windSpeed").textContent = `${wind.speed} m/s`;
  document.getElementById("feelsLike").textContent =
    `${Math.round(main.feels_like)}°C`;
  document.getElementById("dateTime").textContent = new Date().toLocaleString();

  weatherData.style.display = "block";
  
  // Get weekly forecast
  getWeeklyForecast(name);
}

// Get weekly forecast
async function getWeeklyForecast(city) {
  try {
    const response = await fetch(
      `${FORECAST_URL}?q=${city}&appid=${API_KEY}&units=metric`
    );
    
    if (!response.ok) throw new Error("Forecast unavailable");
    
    const data = await response.json();
    displayWeeklyForecast(data);
  } catch (err) {
    console.error("Forecast error:", err);
  }
}

// Display weekly forecast
function displayWeeklyForecast(data) {
  const forecastCards = document.getElementById("forecastCards");
  const weeklyForecast = document.getElementById("weeklyForecast");
  
  forecastCards.innerHTML = "";
  
  // Get one forecast per day (every 8th item = 24 hours)
  const dailyForecasts = data.list.filter((item, index) => index % 8 === 0).slice(0, 7);
  
  dailyForecasts.forEach(forecast => {
    const date = new Date(forecast.dt * 1000);
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    
    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.innerHTML = `
      <div class="forecast-day">${dayName}</div>
      <div class="forecast-icon">${weatherIcons[forecast.weather[0].main] || '🌤️'}</div>
      <div class="forecast-temp">${Math.round(forecast.main.temp)}°C</div>
      <div class="forecast-desc">${forecast.weather[0].description}</div>
    `;
    
    forecastCards.appendChild(card);
  });
  
  weeklyForecast.style.display = "block";
}

// Event listeners
const locationBtn = document.getElementById("locationBtn");

searchBtn.addEventListener("click", () => {
  const location = cityInput.value.trim();
  if (location) {
    getWeather(location);
  }
});

locationBtn.addEventListener("click", getCurrentLocation);

cityInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    const location = cityInput.value.trim();
    if (location) {
      getWeather(location);
    }
  }
});
