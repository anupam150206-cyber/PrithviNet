import json
import pathlib

data_dir = pathlib.Path("data")

files_to_check = [
    "cg_industries.json",
    "cg_air_stations.json",
    "cg_noise_stations_expanded.json",
    "cg_water_stations.json"
]

print("\n" + "="*60)
print("CHECKING FOR DUPLICATE LOCATIONS")
print("="*60)

for filename in files_to_check:
    fp = data_dir / filename
    if not fp.exists():
        continue
    
    data = json.loads(fp.read_text(encoding="utf-8"))
    coords = {}
    duplicates = []
    
    for item in data:
        lat = round(item.get("lat", 0), 4)
        lon = round(item.get("lon", 0), 4)
        coord_key = f"{lat},{lon}"
        
        if coord_key in coords:
            duplicates.append((coords[coord_key], item.get("name") or item.get("location") or item.get("id")))
        else:
            coords[coord_key] = item.get("name") or item.get("location") or item.get("id")
    
    print(f"\n{filename}: {len(data)} items")
    if duplicates:
        print(f"❌ {len(duplicates)} DUPLICATE coordinates found:")
        for prev, curr in duplicates:
            print(f"   • {prev} ↔ {curr}")
    else:
        print("✓ No duplicates found")

print("\n" + "="*60)
