
import React, { useState } from "react";
import { FiSend, FiMessageCircle, FiUser, FiCpu } from "react-icons/fi";
import "./AIAssistant.css";

export default function AIAssistant() {
  const [message, setMessage] = useState("");
  const [orderStage, setOrderStage] = useState("idle");

const [pendingOrder, setPendingOrder] = useState({
  spare_part_id: null,
  spare_part_name: "",
  quantity: 0,
  unit_price: 0,
  total_price: 0,
});

const [customerDetails, setCustomerDetails] = useState({
  customer_name: "",
  phone: "",
  email: "",
  address: "",
});
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hello! Welcome to Mahesh Automotive. I'm your AI assistant. How can I help you find automotive spare parts today?",
    },
  ]);

const createOrder = async () => {
  console.log("CREATE ORDER FUNCTION CALLED");
  try {
    const response = await fetch(
      "http://127.0.0.1:8000/api/orders/chatbot/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...customerDetails,
          spare_part_id: pendingOrder.spare_part_id,
          quantity: pendingOrder.quantity,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to place order.");
    }

    setMessages((prev) => [
      ...prev,
      {
        sender: "bot",
        text: `Your order #${data.order.id} has been submitted successfully! It is waiting for owner approval. Your stock has not been deducted yet.`,
      },
    ]);

    setOrderStage("idle");
  } catch (error) {
    setMessages((prev) => [
      ...prev,
      {
        sender: "bot",
        text: error.message,
      },
    ]);
  }
}; 
const startOrderFromMessage = async (userMessage) => {
  try {
    const quantityMatch = userMessage.match(/\b(\d+)\b/);
    const quantity = quantityMatch ? Number(quantityMatch[1]) : 0;

    if (!quantity) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Please tell me how many units you need.",
        },
      ]);
      return;
    }

    const response = await fetch("http://127.0.0.1:8000/api/parts/");
    const parts = await response.json();

    if (!response.ok) {
      throw new Error("Unable to check inventory.");
    }

    const normalize = (value) =>
      value
        .toLowerCase()
        .replace(/\bbreak\b/g, "brake")
        .replace(/\bpads\b/g, "pad")
        .replace(/\bdiscs\b/g, "disc")
        .replace(/[^a-z0-9 ]/g, "")
        .trim();

    const searchText = normalize(userMessage);

    const part = parts.find((item) =>
      searchText.includes(normalize(item.name))
    );

    if (!part) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "I couldn't identify that spare part in our inventory. Please tell me its exact name.",
        },
      ]);
      return;
    }

    if (quantity > part.stock_quantity) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: `Only ${part.stock_quantity} units of ${part.name} are available.`,
        },
      ]);
      return;
    }

    setPendingOrder({
      spare_part_id: part.id,
      spare_part_name: part.name,
      quantity: quantity,
      unit_price: Number(part.price),
      total_price: Number(part.price) * quantity,
    });

    setOrderStage("collect_name");

    setMessages((prev) => [
      ...prev,
      {
        sender: "bot",
        text: `Great! ${part.name} is available. Quantity: ${quantity}. Total: ₹${Number(part.price) * quantity}. Please enter your full name.`,
      },
    ]);
  } catch (error) {
    setMessages((prev) => [
      ...prev,
      { sender: "bot", text: error.message },
    ]);
  }
};
const handleSend = async (e) => {
  e.preventDefault();
  if (!message.trim()) return;

  const userMessage = message.trim();
  const text = userMessage.toLowerCase();

  setMessages((prev) => [...prev, { sender: "user", text: userMessage }]);
  setMessage("");

  const addBotMessage = (reply) => {
    setMessages((prev) => [...prev, { sender: "bot", text: reply }]);
  };

  // Collect customer details
  if (orderStage === "collect_name") {
    setCustomerDetails((prev) => ({ ...prev, customer_name: userMessage }));
    setOrderStage("collect_phone");
    addBotMessage("Please enter your phone number.");
    return;
  }

  if (orderStage === "collect_phone") {
    setCustomerDetails((prev) => ({ ...prev, phone: userMessage }));
    setOrderStage("collect_email");
    addBotMessage("Please enter your email address.");
    return;
  }

  if (orderStage === "collect_email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userMessage)) {
      addBotMessage("Please enter a valid email address.");
      return;
    }
    setCustomerDetails((prev) => ({ ...prev, email: userMessage }));
    setOrderStage("collect_address");
    addBotMessage("Please enter your full delivery address.");
    return;
  }

  if (orderStage === "collect_address") {
    const updatedDetails = { ...customerDetails, address: userMessage };
    setCustomerDetails(updatedDetails);
    setOrderStage("confirm");

    addBotMessage(
      `Please confirm your order:\n\nPart: ${pendingOrder.spare_part_name}\nQuantity: ${pendingOrder.quantity}\nTotal: ₹${pendingOrder.total_price}\nName: ${updatedDetails.customer_name}\nPhone: ${updatedDetails.phone}\nEmail: ${updatedDetails.email}\nAddress: ${updatedDetails.address}\n\nType YES to submit this order for owner approval, or NO to cancel.`
    );
    return;
  }

  if (orderStage === "confirm") {
    if (["yes", "confirm", "confirmed"].includes(text)) {
      await createOrder();
    } else if (["no", "cancel"].includes(text)) {
      setOrderStage("idle");
      addBotMessage("Your order request has been cancelled.");
    } else {
      addBotMessage("Please type YES to submit or NO to cancel.");
    }
    return;
  }

  // Detect a new order request
  if (
    /\b(want|need|buy|order|purchase)\b/.test(text) &&
    /\b\d+\b/.test(text)
  ) {
    await startOrderFromMessage(userMessage);
    return;
  }

  // Normal AI customer support
  try {
    const response = await fetch("http://127.0.0.1:8000/api/chatbot/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: userMessage,
        history: messages,
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");

    addBotMessage(data.reply);
  } catch (error) {
    addBotMessage("Sorry, something went wrong. Please try again.");
    console.error("Chatbot error:", error);
  }
};

  return (
    <div className="ai-assistant-page">
      <div className="ai-chat-header">
        <div className="ai-header-icon">
          <FiCpu />
        </div>
        <div>
          <h4>Mahesh Automotive AI</h4>
          <p><span className="online-dot"></span> Customer Support Assistant</p>
        </div>
      </div>

      <div className="ai-chat-body">
        {messages.map((item, index) => (
          <div
            key={index}
            className={`ai-message-row ${item.sender}`}
          >
            <div className="ai-avatar">
              {item.sender === "bot" ? <FiCpu /> : <FiUser />}
            </div>

            <div className="ai-message">
              {item.text}
            </div>
          </div>
        ))}
      </div>

      <form className="ai-chat-input" onSubmit={handleSend}>
        <input
          type="text"
          placeholder="Ask about spare parts, prices or orders..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        <button type="submit" disabled={!message.trim()}>
          <FiSend />
        </button>
      </form>
    </div>
  );
}
