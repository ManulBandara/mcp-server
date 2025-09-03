import { useState } from "react";

export default function Home() {
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [emailData, setEmailData] = useState({
    to: "",
    subject: "",
    text: "",
  });

  // Chat Submit
  const handleChat = async () => {
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: chatInput }),
      });
      const data = await res.json();
      if (res.ok) {
        setChatResponse(data.reply);
      } else {
        setChatResponse(data.error || "Error");
      }
    } catch (err) {
      setChatResponse("Request failed");
    }
  };

  // Email Submit
  const handleEmail = async () => {
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(emailData),
      });
      const data = await res.json();
      alert(res.ok ? data.message : data.error);
    } catch (err) {
      alert("Request failed");
    }
  };

  return (
    <div style={{ padding: "2rem" }}>
      <h1>Chat + Email Test</h1>

      {/* Chat Section */}
      <div>
        <h2>Chat with AI</h2>
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="Enter message"
        />
        <button onClick={handleChat}>Send</button>
        <p><strong>AI:</strong> {chatResponse}</p>
      </div>

      {/* Email Section */}
      <div style={{ marginTop: "2rem" }}>
        <h2>Send Email</h2>
        <input
          type="email"
          placeholder="Recipient"
          value={emailData.to}
          onChange={(e) => setEmailData({ ...emailData, to: e.target.value })}
        />
        <input
          type="text"
          placeholder="Subject"
          value={emailData.subject}
          onChange={(e) =>
            setEmailData({ ...emailData, subject: e.target.value })
          }
        />
        <textarea
          placeholder="Message"
          value={emailData.text}
          onChange={(e) => setEmailData({ ...emailData, text: e.target.value })}
        />
        <button onClick={handleEmail}>Send Email</button>
      </div>
    </div>
  );
}
