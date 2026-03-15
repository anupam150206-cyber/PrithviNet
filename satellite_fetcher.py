import os
import earthaccess
from dotenv import load_dotenv

# 1. Load the credentials from your .env file into the system
load_dotenv()

# 2. Tell earthaccess to automatically look for those credentials
# It will automatically find EARTHDATA_USERNAME and EARTHDATA_PASSWORD
try:
    earthaccess.login(strategy="environment")
    print("Successfully logged into NASA Earthdata silently!")
except Exception as e:
    print(f"Failed to login: {e}")
    print("Check if your .env file is set up correctly.")

# ... rest of your satellite download code ...