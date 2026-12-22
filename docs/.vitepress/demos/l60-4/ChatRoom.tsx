import { useEffect, useState } from "react";

type ChatRoomProps = { roomId: string; onLog: (line: string) => void };

function ChatRoom({ roomId, onLog }: ChatRoomProps) {
  useEffect(() => {
    onLog(`✅ Connected to "${roomId}"`);
    return () => onLog(`❌ Disconnected from "${roomId}"`);
  }, [roomId, onLog]);

  return <p>You are in the room: {roomId}</p>;
}

function ChatDemo() {
  const [roomId, setRoomId] = useState("general");
  const [isOpen, setIsOpen] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [addLine] = useState(
    () => (line: string) => setLines((current) => [...current, line]),
  );

  return (
    <div>
      <button onClick={() => setIsOpen(!isOpen)}>{isOpen ? "Close" : "Open"} chat</button>
      {["general", "music", "travel"].map((room) => (
        <button key={room} onClick={() => setRoomId(room)} aria-pressed={room === roomId}>
          {room}
        </button>
      ))}
      {isOpen && <ChatRoom roomId={roomId} onLog={addLine} />}
      <ol>
        {lines.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </div>
  );
}

export { ChatDemo as default };
