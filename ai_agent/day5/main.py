
import os
from pathlib import Path

import chromadb
from dotenv import load_dotenv
from openai import OpenAI

# Locate project folder
PROJECT_ROOT = Path(__file__).resolve().parents[2]

# Load API key
load_dotenv(PROJECT_ROOT / ".env")

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY not found in .env file.")

# Connect to Groq
client = OpenAI(
    api_key=api_key,
    base_url="https://api.groq.com/openai/v1"
)

MODEL = "openai/gpt-oss-20b"

# Create persistent ChromaDB storage
CHROMA_PATH = PROJECT_ROOT / "chroma_db"

chroma_client = chromadb.PersistentClient(
    path=str(CHROMA_PATH)
)

# Create or access collection
collection = chroma_client.get_or_create_collection(
    name="automotive_knowledge"
)


# Load documents from knowledge folder
def load_documents():

    knowledge_folder = PROJECT_ROOT / "knowledge"

    documents = []
    ids = []
    metadatas = []

    for file_path in knowledge_folder.glob("*.txt"):

        content = file_path.read_text(encoding="utf-8")

        if content.strip():

            documents.append(content)
            ids.append(file_path.stem)

            metadatas.append({
                "source": file_path.name
            })

    return documents, ids, metadatas


# Store documents in ChromaDB
def store_documents():

    documents, ids, metadatas = load_documents()

    if not documents:
        print("No knowledge documents found.")
        return

    collection.upsert(
        documents=documents,
        ids=ids,
        metadatas=metadatas
    )

    print(f"Stored {len(documents)} documents in ChromaDB.")


# Retrieve relevant documents
def retrieve_documents(question):

    results = collection.query(
        query_texts=[question],
        n_results=3
    )

    retrieved_documents = results["documents"][0]
    retrieved_metadata = results["metadatas"][0]

    context = ""

    for document, metadata in zip(
        retrieved_documents,
        retrieved_metadata
    ):
        context += (
            f"\nSource: {metadata['source']}\n"
            f"Content: {document}\n"
        )

    return context


# Generate AI answer using retrieved knowledge
def ask_assistant(question):

    context = retrieve_documents(question)

    if not context.strip():
        return "I could not find relevant information."

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": """
                You are an automotive assistant for Mahesh Automotive.

                Answer using only the retrieved knowledge below.

                Rules:
                - Do not invent business policies.
                - If the retrieved information does not answer
                  the question, say so.
                - Explain answers in simple English.
                - Clearly distinguish sample policies from
                  confirmed real business policies.

                Retrieved knowledge:
                """ + context
            },
            {
                "role": "user",
                "content": question
            }
        ]
    )

    return response.choices[0].message.content


# Main application
if __name__ == "__main__":

    print("======================================")
    print(" MAHESH AUTOMOTIVE AI - DAY 5")
    print("======================================")

    # Add knowledge documents to ChromaDB
    store_documents()

    print("\nKnowledge base is ready.")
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
