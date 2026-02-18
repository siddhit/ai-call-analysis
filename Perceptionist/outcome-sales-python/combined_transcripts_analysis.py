import os
import openai
import re
from dotenv import load_dotenv

# Load API key from .env file
load_dotenv()
openai.api_key = os.getenv("OPENAI_API_KEY")

# Define paths
transcripts_folder = os.getenv("TRANSCRIPTS_PATH", "./Transcripts")
output_combined_file = os.getenv("COMBINED_OUTPUT", "./combined_transcripts.txt")
analysis_output_folder = os.getenv("ANALYSIS_PATH", "./Analysis")

os.makedirs(analysis_output_folder, exist_ok=True)

# Preprocessing function to clean transcripts
def preprocess_transcript(text):
    """
    Clean up transcript text to remove filler words and extra whitespace.
    """
    text = re.sub(r"\b(um|uh|like|you know|okay|so|well)\b", "", text, flags=re.IGNORECASE)  # Remove filler words
    text = re.sub(r"\s+", " ", text).strip()  # Remove extra whitespace
    return text

# Combine transcripts into manageable batches
def combine_transcripts(folder_path, batch_size=5, max_length=10000):
    """
    Combine transcript files into smaller batches with headers.
    """
    combined_batches = []
    batch_text = ""
    batch_count = 0
    file_list = [f for f in os.listdir(folder_path) if f.endswith(".txt")]
    for idx, file_name in enumerate(file_list):
        file_path = os.path.join(folder_path, file_name)
        with open(file_path, "r") as f:
            transcript_text = preprocess_transcript(f.read())

        # Extract ID and Prospect Name
        prospect_id, prospect_name = file_name.replace(".txt", "").split("-", 1)
        header = f"---\nProspect Name: {prospect_name}\nID: {prospect_id}\n---\n"
        full_text = header + transcript_text + "\n\n"

        # Add to batch, check size
        if len(batch_text) + len(full_text) > max_length or (idx + 1) % batch_size == 0:
            combined_batches.append(batch_text)
            batch_text = full_text
            batch_count += 1
        else:
            batch_text += full_text

    # Append any remaining text
    if batch_text:
        combined_batches.append(batch_text)
    return combined_batches

# Analyze each batch with OpenAI
def analyze_with_openai(input_text, output_file):
    """
    Send the combined transcripts batch to OpenAI GPT for analysis.
    """
    prompt = f"""
    You are a marketing and SEO expert for a home remodeling business. 
    Analyze the following combined call transcripts to identify:

    1. Top 5-10 high-value keywords and phrases that attract prospects.
    2. The most common customer pain points (e.g., cost savings, quality work, speed).
    3. Short, actionable suggestions for improving:
       - Google PPC campaigns
       - Social media ads (Facebook, Instagram)
       - Website content headlines and CTAs.

    Keep the output concise, actionable, and focused on driving leads.

    Combined Call Transcripts:
    {input_text}
    """

    print("Sending batch data to OpenAI for analysis...")
    try:
        response = openai.ChatCompletion.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": "You are an SEO and marketing expert."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=1500,
            temperature=0.5
        )
        insights = response.choices[0].message.content
        with open(output_file, "w") as f:
            f.write(insights)
        print(f"Analysis saved to: {output_file}")
    except Exception as e:
        print(f"Error analyzing batch: {e}")

# Main function
def main():
    """
    Main function to combine and analyze transcript batches.
    """
    print("Combining transcripts into manageable batches...")
    combined_batches = combine_transcripts(transcripts_folder)

    if not combined_batches:
        print("No transcripts found or failed to combine.")
        return

    print(f"Processing {len(combined_batches)} batches...")
    for idx, batch in enumerate(combined_batches):
        batch_output_file = os.path.join(analysis_output_folder, f"batch_{idx + 1}_analysis.txt")
        print(f"Analyzing batch {idx + 1}...")
        analyze_with_openai(batch, batch_output_file)

    print("Analysis complete. All results saved.")

if __name__ == "__main__":
    main()