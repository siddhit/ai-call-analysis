import os

# Paths
analysis_folder = os.getenv("ANALYSIS_PATH", "./Analysis")
combined_output_file = os.getenv("FINAL_OUTPUT", "./final_combined_analysis.txt")

def combine_analysis_files(folder, output_file):
    combined_text = ""
    for file_name in sorted(os.listdir(folder)):
        if file_name.startswith("batch") and file_name.endswith("_analysis.txt"):
            file_path = os.path.join(folder, file_name)
            with open(file_path, "r") as f:
                combined_text += f"---\n{file_name}:\n---\n{f.read()}\n\n"

    with open(output_file, "w") as f:
        f.write(combined_text)
    print(f"Combined analysis saved to: {output_file}")

combine_analysis_files(analysis_folder, combined_output_file)