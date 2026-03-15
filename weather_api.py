import requests

# Get your free key at: https://openweathermap.org/api
OWM_API_KEY = "21ef4db4daf084520ae5784b684649e6"
LAT, LON = 21.2514, 81.6296

def get_live_wind():
    url = f"https://api.openweathermap.org/data/2.5/weather?lat={LAT}&lon={LON}&appid={OWM_API_KEY}"
    response = requests.get(url).json()
    
    wind_data = response.get('wind', {})
    print(f"Wind Speed: {wind_data.get('speed')} m/s")
    print(f"Wind Direction: {wind_data.get('deg')} degrees")

get_live_wind()