import os
import asyncio
from deepgram import Deepgram
from dotenv import load_dotenv
import openai
import re
import json

# Load environment variables
load_dotenv()
DG_API_KEY = os.getenv("DEEPGRAM_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

# Initialize Deepgram and OpenAI clients
dg_client = Deepgram(DG_API_KEY)
openai.api_key = OPENAI_API_KEY

# Define folders
audio_folder = os.getenv("AUDIO_PATH", "./AudioDownloads")
transcripts_folder = os.getenv("TRANSCRIPTS_PATH", "./Transcripts")
analysis_output = os.getenv("ANALYSIS_PATH", "./Analysis")

os.makedirs(transcripts_folder, exist_ok=True)
os.makedirs(analysis_output, exist_ok=True)


async def transcribe_audio(file_path, file_name):
    """
    Transcribe a single audio file using Deepgram.
    """
    print(f"Transcribing file: {file_name}")
    try:
        with open(file_path, "rb") as audio_file:
            response = await dg_client.transcription.prerecorded(
                audio_file, {"punctuate": True, "language": "en"}
            )
        transcript = response["results"]["channels"][0]["alternatives"][0]["transcript"]
        transcript_file = os.path.join(transcripts_folder, f"{file_name}.txt")
        with open(transcript_file, "w") as f:
            f.write(transcript)
        print(f"Transcription saved: {transcript_file}")
        return transcript_file
    except Exception as e:
        print(f"Error processing {file_name}: {e}")
        return None


def analyze_transcript(file_path):
    """
    Send transcript content to OpenAI GPT for keyword analysis and suggestions.
    """
    print(f"Analyzing transcript: {file_path}")
    with open(file_path, "r") as file:
        transcript = file.read()

    # Send transcript to ChatGPT for analysis
    prompt = f"""
    Analyze the following call transcript to identify:
    1. Key phrases and words likely leading to a successful outcome.
    2. Verbal cues or patterns leading to appointment confirmations.
    3. Suggestions to improve similar calls for longer durations and better conversions.

    Call Transcript:
    {transcript}
    """

    try:
        response = openai.ChatCompletion.create(
            model="gpt-4",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=500
        )
        insights = response["choices"][0]["message"]["content"]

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