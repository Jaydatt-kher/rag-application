import { useState, useEffect } from "react";
import Upload from "./components/Upload";
import Chat from "./components/Chat";

function App() {
  const [fileInfo, setFileInfo] = useState({ id: null, name: null });
  const [messages, setMessages] = useState([]);
  const [theme, setTheme] = useState("dark");

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === "light" ? "dark" : "light"));
  };

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
  }, [theme]);
  
  const handleNewChat = () => {
    setFileInfo({ id: null, name: null });
    setMessages([]);
  };

  return (
    <div className="app-container">
      <div className="header">
        <h1>Ask My Doc</h1>
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
        </button>
      </div>

      {!fileInfo.id ? (
        <Upload setFileInfo={setFileInfo} setMessages={setMessages} />
      ) : (
        <Chat fileInfo={fileInfo} messages={messages} setMessages={setMessages} onNewChat={handleNewChat} />
      )}
    </div>
  );
}

export default App;