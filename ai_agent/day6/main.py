
import json
import os
from pathlib import Path

import chromadb
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage 
from langchain_core.tools import tool
from langgraph.graph import StateGraph, START, MessagesState
from langgraph.prebuilt import ToolNode, tools_condition


# --------------------------------
# 1. PROJECT CONFIGURATION
# --------------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[2]

load_dotenv(PROJECT_ROOT / ".env")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY not found in the root .env file")


# --------------------------------
# 2. LOAD INVENTORY DATA
# --------------------------------

DATA_FILE = PROJECT_ROOT / "data" / "spare_parts.json"

with open(DATA_FILE, "r", encoding="utf-8") as file:
    inventory = json.load(file)


# --------------------------------
# 3. CONNECT TO CHROMADB
# --------------------------------

chroma_client = chromadb.PersistentClient(
    path=str(PROJECT_ROOT / "chroma_db")
)

collection = chroma_client.get_or_create_collection(
    name="automotive_knowledge"
)


# --------------------------------
# 4. DEFINE AI TOOLS
# --------------------------------


@tool
def search_part(part_name: str) -> str:
    """Search the spare parts inventory using a part name."""

    search_words = part_name.lower().strip().split()

    results = []

    for part in inventory:
        part_words = part["name"].lower().split()

        if all(
            any(
                word == part_word
                or word.rstrip("s") == part_word.rstrip("s")
                for part_word in part_words
            )
            for word in search_words
        ):
            results.append(part)

    if not results:
        return f"No spare part found matching {part_name}."

    return json.dumps(results, indent=2)



@tool
def check_stock(part_name: str) -> str:
    """Check the available stock and price of a spare part."""

    search_words = part_name.lower().strip().split()

    for part in inventory:
        part_words = part["name"].lower().split()

        if all(
            any(
                word.rstrip("s") == part_word.rstrip("s")
                for part_word in part_words
            )
            for word in search_words
        ):
            return (
                f"Part: {part['name']}\n"
                f"Available stock: {part['stock']}\n"
                f"Price: Rs. {part['price']}"
            )

    return f"{part_name} was not found in inventory."



@tool
def check_low_stock() -> str:
    """Find all spare parts whose stock is at or below reorder level."""

    low_stock_parts = []

    for part in inventory:
        if part["stock"] <= part["reorder_level"]:
            low_stock_parts.append(
                {
                    "name": part["name"],
                    "stock": part["stock"],
                    "reorder_level": part["reorder_level"]
                }
            )

    if not low_stock_parts:
        return "There are no low-stock spare parts."

    return json.dumps(low_stock_parts, indent=2)


@tool
def search_knowledge(question: str) -> str:
    """Search the automotive knowledge base for warranty, return and maintenance information."""

    results = collection.query(
        query_texts=[question],
        n_results=3
    )

    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]

    if not documents:
        return "No relevant information was found in the knowledge base."

    output = []

    for document, metadata in zip(documents, metadatas):
        source = metadata.get("source", "Unknown source")
        output.append(f"Source: {source}\nInformation: {document}")

    return "\n\n".join(output)


# --------------------------------
# 5. REGISTER TOOLS
# --------------------------------

tools = [
    search_part,
    check_stock,
    check_low_stock,
    search_knowledge
]


# --------------------------------
# 6. CONNECT GROQ MODEL
# --------------------------------

llm = ChatGroq(
    model="openai/gpt-oss-20b",
    temperature=0
)

llm_with_tools = llm.bind_tools(tools)


# --------------------------------
# 7. DEFINE AGENT
# --------------------------------



SYSTEM_PROMPT = """
You are Mahesh Automotive AI Assistant.

You help customers find automotive spare parts,
check availability, and understand company policies.

AVAILABLE TOOLS:
1. search_part: Search inventory.
2. check_stock: Get stock quantity and price.
3. check_low_stock: Find low-stock parts.
4. search_knowledge: Search warranty, return and maintenance information.

INVENTORY RULES:
- For stock questions, ALWAYS call check_stock.
- For spare part searches, ALWAYS call search_part.
- For warranty, return and maintenance questions,
  ALWAYS call search_knowledge.
- Never invent stock quantities or prices.
- Use actual tool results.
- If information is unavailable, clearly say so.

ORDERING RULES:
- Help customers select products and quantities.
- Check product availability before discussing an order.
- Calculate totals using actual inventory prices.
- Collect customer name, phone number and full delivery address.
- Ask the customer to explicitly confirm the order.
- Never claim an order is created unless the backend confirms it.
- Never claim an order is approved unless the backend confirms it.
- Never claim stock has been deducted unless the backend confirms it.

PAYMENT RULES:
- Never create or invent payment links.
- Never claim payment has been received because a customer says "paid".
- Never confirm a payment without verified payment information from the backend.
- Do not invent delivery dates or tracking numbers.

IMPORTANT:
- Actual order creation, customer saving, stock updates and
  payment verification must be performed by the backend.
- Never pretend to perform database operations.
- Inventory and policies currently contain fictional sample training data.

Provide friendly, clear and simple responses.
"""



def agent_node(state: MessagesState):
    response = llm_with_tools.invoke(state["messages"])
    return {"messages": [response]}


# --------------------------------
# 8. BUILD LANGGRAPH WORKFLOW
# --------------------------------

workflow = StateGraph(MessagesState)

workflow.add_node("agent", agent_node)

workflow.add_node("tools", ToolNode(tools))

workflow.add_edge(START, "agent")

workflow.add_conditional_edges(
    "agent",
    tools_condition
)

workflow.add_edge("tools", "agent")

app = workflow.compile()


# --------------------------------
# 9. RUN THE AI AGENT
# --------------------------------

def run_agent(question: str):

    response = app.invoke(
        {
            "messages": [
                SystemMessage(content=SYSTEM_PROMPT),
                HumanMessage(content=question)
            ]
        }
    )

    return response["messages"][-1].content


def run_agent(question: str, history=None):

    messages = [SystemMessage(content=SYSTEM_PROMPT)]

    # Restore previous conversation
    for item in history or []:
        if item.get("sender") == "user":
            messages.append(
                HumanMessage(content=item.get("text", ""))
            )
        elif item.get("sender") == "bot":
            messages.append(
                AIMessage(content=item.get("text", ""))
            )

    # Add the latest customer message
    messages.append(HumanMessage(content=question))

    response = app.invoke({"messages": messages})

    return response["messages"][-1].content

if __name__ == "__main__":

    print("=" * 45)
    print(" MAHESH AUTOMOTIVE AI - DAY 6")
    print(" LANGGRAPH AGENT")
    print("=" * 45)

    print("\nAgent is ready!")
    print("Type 'exit' to stop.\n")

    while True:

        question = input("You: ").strip()

        if question.lower() in ["exit", "quit"]:
            print("Thank you for using Mahesh Automotive AI!")
            break

        if not question:
            continue

        try:
            answer = run_agent(question)

            print("\nAI Assistant:")
            print(answer)
            print("\n" + "-" * 45)

        except Exception as error:
            print(f"\nError: {error}")
