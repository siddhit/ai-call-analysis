import os
import asyncio
from deepgram import Deepgram
from dotenv import load_dotenv
import openai
import re
import json
import mimetypes
import subprocess
import mimetypes

# Load environment variables
load_dotenv()
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

# Initialize Deepgram and OpenAI clients
dg_client = Deepgram(DEEPGRAM_API_KEY)
openai.api_key = OPENAI_API_KEY

# Define folders
audio_folder = os.getenv("AUDIO_PATH", "./AudioDownloads")
transcripts_folder = os.getenv("TRANSCRIPTS_PATH", "./Transcripts")
analysis_output = os.getenv("ANALYSIS_PATH", "./Analysis")

os.makedirs(transcripts_folder, exist_ok=True)
os.makedirs(analysis_output, exist_ok=True)

def validate_audio(file_path):
    """
    Validates the audio file format using FFmpeg.
    Logs corrupt files to 'corrupt_files.log'.
    """
    try:
        result = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", file_path, "-f", "null", "-"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        if result.returncode != 0:
            print(f"Invalid or corrupt audio file: {file_path}")
            with open("corrupt_files.log", "a") as log:
                log.write(f"{file_path}\n")
            return False
        return True
    except Exception as e:
        print(f"Error validating audio file {file_path}: {e}")
        return False

async def transcribe_audio(file_path, file_name):
    """
    Transcribe a single audio file using Deepgram after validating it.
    """
    print(f"Transcribing file: {file_name}")
    try:
        # Validate audio format
        if not validate_audio(file_path):
            print(f"Skipping corrupt file: {file_path}")
            return None  # Return None instead of raising an exception

        # Detect MIME type
        mime_type, _ = mimetypes.guess_type(file_path)
        if not mime_type:
            mime_type = "audio/mpeg"

        with open(file_path, "rb") as audio_file:
            response = await dg_client.transcription.prerecorded(
                {"buffer": audio_file.read(), "mimetype": mime_type},
                {"punctuate": True, "language": "en"}
            )

        # Extract transcript
        transcript = response["results"]["channels"][0]["alternatives"][0]["transcript"]
        transcript_file = os.path.join(transcripts_folder, f"{file_name}.txt")
        with open(transcript_file, "w") as f:
            f.write(transcript)
        print(f"Transcription saved: {transcript_file}")
        return transcript_file

    except Exception as e:
        print(f"Error processing {file_name}: {e}")
        return None  # Skip errors without stopping the script

def analyze_transcript(file_path):
    """
    Send transcript content to OpenAI GPT for keyword analysis and suggestions.
    """
    print(f"Analyzing transcript: {file_path}")
    with open(file_path, "r") as file:
        transcript = file.read()

    # Prepare the prompt for OpenAI
    prompt = f"Analyze the following call transcript that resulted in Unknown. "
    prompt += """Context: We are a full-service, one-stop-shop for bath remodels specializing in tub to shower conversions (and vice versa), tub and shower upgrades, vanities, and full remodels. Our call handler service is named Perceptionist, and our agents follow a script:

We are a full-service, one-stop-shop company that is family-run. We specialize in bathroom remodeling and have a wide variety of service options. Our services include bathtub updates, shower updates, bath to shower conversions, shower to bathtub conversions and full remodels. We offer curated design collections to make the decision process easy.

Service                                   	                                     Price Range

Shower to Tub Conversions   			                $12,000 - $18,000
Tub to Shower Conversions              		                $12,000 - $18,000
Shower Updates                  		                               $11,000   - $18,000
Bathtub Updates                                                           $12,000   - $18,000
Full Bathroom Remodel					               $22,000+ depending on size

This location DOES NOT offer stand alone bathtub dent/scratch resurfacing, chipped tile repair, toilet replacements, drain line additions, regrouting/resealing services. These are offered as part of an overall remodel service. If requested, send a message, the local office will call back to discuss further and make a referral.

Countertops: Standalone / In-Conjunction     Cabinets: Standalone / In-Conjunction     Lighting: Standalone / In-Conjunction
Flooring: Standalone / In-Conjunction     Wall Painting: No

Identify:
1. How long it took for the call to be picked up (if not explicitly provided).
2. Keywords and phrases used correctly or incorrectly.
3. Whether services were explained clearly.
4. Factors contributing to the outcome.
5. Suggestions for improvement if the call failed, or best practices if successful.
6. Evaluate the politeness, knowledge, and ability of the Perceptionist agent in assisting the customer, including whether they informed the customer if a requested service is not provided (e.g., chipped tile repair is a handyman job).

Call Transcript:
{transcript}
"""

    try:
        response = openai.ChatCompletion.create(  # Updated OpenAI API call
            model="gpt-4",
            messages=[{"role": "system", "content": "You are an assistant analyzing call transcripts."},
                      {"role": "user", "content": prompt}],
            max_tokens=500,
            temperature=0.7
        )
        insights = response.choices[0].message.content

        # Save analysis output
        analysis_file = os.path.join(analysis_output, os.path.basename(file_path).replace(".txt", "_analysis.txt"))
        with open(analysis_file, "w") as f:
            f.write(insights)
        print(f"Analysis saved: {analysis_file}")
    except Exception as e:
        print(f"Error analyzing transcript: {e}")

async def main():
    """
    Main function: Transcribe and analyze audio files.
    """
    audio_files = [f for f in os.listdir(audio_folder) if f.endswith(".mp3")]
    if not audio_files:
        print("No audio files found.")
        return

    print("Starting transcription and analysis...")

    # Transcribe and analyze files
    for audio_file in audio_files:
        file_path = os.path.join(audio_folder, audio_file)
        transcript_file = await transcribe_audio(file_path, audio_file)
        if transcript_file:
            analyze_transcript(transcript_file)

    print("Process complete.")


# Run the workflow
asyncio.run(main())