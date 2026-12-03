
import json
from pathlib import Path

# Find the JSON file from the project folder
DATA_FILE = (
    Path(__file__).resolve().parents[2]
    / "data"
    / "spare_parts.json"
)


def load_parts():
    with open(DATA_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def display_all_parts():
    parts = load_parts()

    print("\n--- ALL SPARE PARTS ---")

    for part in parts:
        print(
            f"ID: {part['id']} | "
            f"Name: {part['name']} | "
            f"Price: Rs.{part['price']} | "
            f"Stock: {part['stock']}"
        )


def search_part():
    parts = load_parts()
    search_name = input("Enter spare part name: ").strip().lower()

    found = [
        part for part in parts
        if search_name in part["name"].lower()
    ]

    if found:
        for part in found:
            print("\nPart Found!")
            print("Name:", part["name"])
            print("Category:", part["category"])
            print("Vehicle:", part["vehicle"])
            print("Price: Rs.", part["price"])
            print("Stock:", part["stock"])
    else:
        print("Sorry, spare part not found.")


def check_low_stock():
    parts = load_parts()

    print("\n--- LOW STOCK ALERT ---")

    low_stock_parts = [
        part for part in parts
        if part["stock"] <= part["reorder_level"]
    ]

    if not low_stock_parts:
        print("No low-stock items.")
        return

    for part in low_stock_parts:
        print(
            f"{part['name']} | "
            f"Available: {part['stock']} | "
            f"Reorder level: {part['reorder_level']}"
        )


def main():
    while True:
        print("\n===== MAHESH AUTOMOTIVE =====")
        print("1. Display all spare parts")
        print("2. Search spare part")
        print("3. Check low stock")
        print("4. Exit")

        choice = input("\nEnter your choice: ").strip()

        if choice == "1":
            display_all_parts()

        elif choice == "2":
            search_part()

        elif choice == "3":
            check_low_stock()

        elif choice == "4":
            print("Thank you!")
            break

        else:
            print("Invalid choice. Try again.")


if __name__ == "__main__":
    main()
