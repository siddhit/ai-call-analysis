import os
import requests
import pandas as pd
from tqdm import tqdm

# Load the Excel file
file_path = 'outcome_q1.xlsx'  # Update to the correct file path
sales_df = pd.read_excel(file_path, sheet_name='Sheet1')

# Set the download folder
download_folder = os.getenv("DOWNLOAD_PATH", "./AudioDownloads")
os.makedirs(download_folder, exist_ok=True)

# Base API URL for audio download
base_api_url = "https://connect.perceptionist.com/api/Recordings/PlayCallRecording?interactionID="

# Loop through each row in the dataframe and download the audio
print("Starting audio downloads...")
for _, row in tqdm(sales_df.iterrows(), total=len(sales_df)):
    interaction_id = row['ID']
    prospect_name = row['Prospect Name'].replace(' ', '_')  # Replace spaces with underscores for file naming
    audio_url = f"{base_api_url}{interaction_id}"  # Construct the API URL
    file_name = f"{interaction_id}-{prospect_name}.mp3"
    file_path = os.path.join(download_folder, file_name)

    try:
        print(f"Requesting audio for Interaction ID: {interaction_id}")
        # Send GET request to download the audio file
        response = requests.get(audio_url, stream=True)

        # Check the HTTP status code
        response.raise_for_status()  # Raise an exception for HTTP errors

        # NEW: Check if the response contains audio content
        if "audio" not in response.headers.get("Content-Type", ""):
            # If it's not an audio file, print the response content (likely an error message)
            print(f"Unexpected response for Interaction ID {interaction_id}: {response.text}")
            continue

        # Save the audio file if valid
        with open(file_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        print(f"Downloaded: {file_name}")

    except Exception as e:
        # Print error message if the download fails
        print(f"Failed to download audio for Interaction ID {interaction_id}: {e}")

print("Audio downloads complete.")