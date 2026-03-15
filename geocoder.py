from geopy.geocoders import Nominatim
import pandas as pd
import time

def add_coordinates():
    df = pd.read_csv("data/cecb_full_163_list.csv")
    geolocator = Nominatim(user_agent="geoguardian_bot")
    
    lats, lons = [], []
    print("📍 Geocoding industries (this will take a minute)...")

    for index, row in df.iterrows():
        query = f"{row['name']}, {row['district']}, Chhattisgarh, India"
        try:
            # We add a small delay to avoid getting blocked by OpenStreetMap
            time.sleep(1) 
            location = geolocator.geocode(query)
            if location:
                lats.append(location.latitude)
                lons.append(location.longitude)
            else:
                # Default to district center if industry name isn't found
                lats.append(None)
                lons.append(None)
        except:
            lats.append(None)
            lons.append(None)

    df['latitude'] = lats
    df['longitude'] = lons
    df.to_csv("data/cecb_industries_with_coords.csv", index=False)
    print("✨ Geocoding complete! Ready for mapping.")

if __name__ == "__main__":
    add_coordinates()