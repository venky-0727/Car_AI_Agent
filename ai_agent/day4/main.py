
import json
from pathlib import Path

from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.tools import tool
from langchain_core.messages import (
    SystemMessage,
    HumanMessage,
    ToolMessage
)

# Find project folder
PROJECT_ROOT = Path(__file__).resolve().parents[2]

# Load API key
load_dotenv(PROJECT_ROOT / ".env")

# Load spare-parts data
DATA_FILE = PROJECT_ROOT / "data" / "spare_parts.json"

with open(DATA_FILE, "r", encoding="utf-8") as file:
    spare_parts = json.load(file)


# TOOL 1: Search spare parts
@tool
def search_part(part_name: str) -> str:
    """Search the automotive spare-parts catalogue by part name."""

    results = [
        part for part in spare_parts
        if part_name.lower() in part["name"].lower()
    ]

    if not results:
        return f"No spare part found matching '{part_name}'."

    output = []

    for part in results:
        output.append(
            f"Name: {part['name']}, "
            f"Category: {part['category']}, "
            f"Vehicle: {part['vehicle']}, "
            f"Price: Rs.{part['price']}, "
            f"Stock: {part['stock']}"
        )

    return "\n".join(output)


# TOOL 2: Check stock quantity
@tool
def check_stock(part_name: str) -> str:
    """Check the available stock quantity of a spare part."""

    results = [
        part for part in spare_parts
        if part_name.lower() in part["name"].lower()
    ]

    if not results:
        return f"'{part_name}' is not available in the catalogue."

    return "\n".join(
        f"{part['name']}: {part['stock']} units available."
        for part in results
    )


# TOOL 3: Check low-stock parts
@tool
def check_low_stock() -> str:
    """Find spare parts whose stock is at or below reorder level."""

    low_stock = [
        part for part in spare_parts
        if part["stock"] <= part["reorder_level"]
    ]

    if not low_stock:
        return "There are no low-stock spare parts."

    output = []

    for part in low_stock:
        output.append(
            f"{part['name']}: "
            f"{part['stock']} units available. "
            f"Reorder level: {part['reorder_level']}."
        )

    return "\n".join(output)


# Register available tools
tools = [
    search_part,
    check_stock,
    check_low_stock
]

tool_map = {
    selected_tool.name: selected_tool
    for selected_tool in tools
}


# Connect Groq model
llm = ChatGroq(
    model="openai/gpt-oss-20b",
    temperature=0
)

# Give tools to the AI model
llm_with_tools = llm.bind_tools(tools)


SYSTEM_PROMPT = """
You are the AI agent for Mahesh Automotive.

You help customers and shopkeepers with automotive spare parts.

You have access to these tools:
1. search_part
2. check_stock
3. check_low_stock

Instructions:
- Use the appropriate tool for inventory questions.
- Never invent prices or stock quantities.
- Use tool results when answering inventory questions.
- If a part is not in the catalogue, clearly say so.
- Explain results in simple English.
- Do not claim to create orders or change inventory.
"""


# AI agent execution
def ask_agent(question):

    messages = [
        SystemMessage(content=SYSTEM_PROMPT),
        HumanMessage(content=question)
    ]

    # Allow the AI to call tools and process their results
    for attempt in range(5):

        response = llm_with_tools.invoke(messages)

        messages.append(response)

        # If no more tools are requested, return final answer
        if not response.tool_calls:
            return response.content

        # Execute each requested tool
        for tool_call in response.tool_calls:

            tool_name = tool_call["name"]
            tool_args = tool_call["args"]
            tool_id = tool_call["id"]

            selected_tool = tool_map.get(tool_name)

            if selected_tool is None:
                result = f"Unknown tool: {tool_name}"
            else:
                result = selected_tool.invoke(tool_args)

            print(f"\n[Tool executed: {tool_name}]")

            messages.append(
                ToolMessage(
                    content=str(result),
                    tool_call_id=tool_id
                )
            )

    return "I could not complete the request within the tool-call limit."


# Main application
if __name__ == "__main__":

    print("======================================")
    print(" MAHESH AUTOMOTIVE AI AGENT - DAY 4")
    print("======================================")
    print("Available tools: Search, Stock, Low Stock")
    print("Type 'exit' to stop.\n")

    while True:

        question = input("You: ").strip()

        if question.lower() in ["exit", "quit"]:
            print("Assistant: Goodbye!")
            break

        if not question:
            continue

        try:
            answer = ask_agent(question)
            print("\nAssistant:", answer, "\n")

        except Exception as error:
            print("\nError:", error, "\n")
