
import json
from pathlib import Path

from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

# Load environment variables
PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")

# Load spare-parts data
DATA_FILE = PROJECT_ROOT / "data" / "spare_parts.json"

with open(DATA_FILE, "r", encoding="utf-8") as file:
    spare_parts = json.load(file)


# Convert catalogue into readable text
def get_inventory_context():
    context = ""

    for part in spare_parts:
        context += (
            f"Part: {part['name']}, "
            f"Category: {part['category']}, "
            f"Vehicle: {part['vehicle']}, "
            f"Price: Rs.{part['price']}, "
            f"Stock: {part['stock']}, "
            f"Reorder Level: {part['reorder_level']}\n"
        )

    return context


# Connect to Groq through LangChain
llm = ChatGroq(
    model="openai/gpt-oss-20b",
    temperature=0
)


# Create a prompt template
prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """
        You are an AI assistant for Mahesh Automotive.

        Answer questions using the provided spare-parts catalogue.

        Catalogue:
        {inventory}

        Rules:
        1. Use catalogue information for prices and stock.
        2. Never invent stock quantities or prices.
        3. If a part is not in the catalogue, say it is not listed.
        4. Explain automotive concepts in simple English.
        5. Do not claim to place orders or update inventory.
        """
    ),
    ("human", "{question}")
])


# Build the LangChain pipeline
chain = prompt | llm | StrOutputParser()


# Ask the AI assistant
def ask_assistant(question):
    inventory = get_inventory_context()

    response = chain.invoke({
        "inventory": inventory,
        "question": question
    })

    return response


# Main program
if __name__ == "__main__":

    print("===================================")
    print(" MAHESH AUTOMOTIVE AI - DAY 3")
    print("===================================")
    print("Type 'exit' to stop.\n")

    while True:

        question = input("You: ").strip()

        if question.lower() in ["exit", "quit"]:
            print("Assistant: Goodbye!")
            break

        if not question:
            continue

        try:
            answer = ask_assistant(question)
            print("\nAssistant:", answer, "\n")

        except Exception as error:
            print("\nError:", error, "\n")
