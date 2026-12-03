
import os
from dotenv import load_dotenv
from openai import OpenAI

# Load the API key from the .env file
load_dotenv()

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY not found. Check your .env file.")

# Connect to Groq
client = OpenAI(
    api_key=api_key,
    base_url="https://api.groq.com/openai/v1"
)

MODEL = "openai/gpt-oss-20b"

SYSTEM_PROMPT = """
You are an AI assistant for Mahesh Automotive,
an automotive spare parts business.

Help customers with:
- Understanding automotive spare parts
- Finding suitable parts
- Basic vehicle maintenance information
- Explaining spare-part terminology

For now, you are a learning prototype.
Do not claim to check real inventory, prices, or orders.
If information is unavailable, say so clearly.
Use simple and friendly English.
"""

def ask_assistant(question):
    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": question}
        ]
    )

    return response.choices[0].message.content


if __name__ == "__main__":
    print("Mahesh Automotive AI Assistant")
    print("Type 'exit' to stop.\n")

    while True:
        question = input("You: ").strip()

        if question.lower() in ["exit", "quit"]:
            print("Assistant: Thank you! Goodbye.")
            break

        if not question:
            continue

        try:
            answer = ask_assistant(question)
            print("\nAssistant:", answer, "\n")
        except Exception as error:
            print("\nError:", error, "\n")
