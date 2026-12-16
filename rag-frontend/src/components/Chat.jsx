import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { api } from "../api";

export default function Chat({ fileInfo, messages, setMessages, onNewChat }) {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Prevent multiple sendMessage calls
  const sendLock = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    // 🔐 Prevent double execution
    if (sendLock.current) return;
    sendLock.current = true;

    const userMessage = { sender: "user", text: input };
    const newMessages = [...messages, userMessage];

    setMessages(newMessages);
    setIsLoading(true);
    setInput("");

    const formData = new FormData();
    formData.append("file_id", fileInfo.id);
    formData.append("query", userMessage.text);
    formData.append("target_lang", fileInfo.lang);

    try {
      const res = await api.post("/ask", formData);
      const botMessage = { sender: "bot", text: res.data.answer };

      setMessages([...newMessages, botMessage]);
    } catch (error) {
      const errorMessage =
        error.response?.data?.error || "An error occurred on the server.";

      setMessages([
        ...newMessages,
        { sender: "bot", text: `Error: ${errorMessage}` },
      ]);
    } finally {
      setIsLoading(false);
      sendLock.current = false; // 🔓 unlock after request finishes
    }
  };

  // FIXED: use onKeyDown (onKeyPress triggers twice in React)
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chat-view">
      <div className="chat-header">
        <p>
          Chatting with: <strong>{fileInfo.name}</strong>
        </p>
        <button onClick={onNewChat}>Upload New PDF</button>
      </div>

      <div className="chat-container">
        <div className="messages">
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.sender}`}>
              {msg.sender === "bot" ? (
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              ) : (
                msg.text
              )}
            </div>
          ))}

          {isLoading && <div className="message bot">Thinking...</div>}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question..."
          disabled={isLoading}
        />
        <button onClick={sendMessage} disabled={isLoading}>
          Send
        </button>
      </div>
    </div>
  );
}
