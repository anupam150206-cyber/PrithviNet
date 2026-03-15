import requests

# Get your free token at: https://aqicn.org/data-platform/token/
WAQI_TOKEN = "da650739a1a57f18096fe2f6fc20882f3c49b18f"
# Coordinates for Raipur, Chhattisgarh
LAT, LON = 21.2514, 81.6296 

def get_live_aqi():
    url = f"https://api.waqi.info/feed/geo:{LAT};{LON}/?token={WAQI_TOKEN}"
    response = requests.get(url).json()
    
    if response['status'] == 'ok':
        data = response['data']
        print(f"Live AQI: {data['aqi']}")
        # Extract specific pollutants if available
        if 'pm25' in data['iaqi']:
            print(f"PM 2.5: {data['iaqi']['pm25']['v']}")
    else:
        print("Error fetching data")

get_live_aqi()