import React, { useState } from "react";
import { Landing } from "./components/Landing";
import { Room } from "./components/Room";

export default function App() {
  const [inRoom, setInRoom] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [password, setPassword] = useState("");

  const handleCreate = async (pwd?: string) => {
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pwd }),
      });
      const data = await response.json();
      setRoomId(data.roomId);
      setPassword(pwd || "");
      setInRoom(true);
    } catch (err) {
      console.error("Error creating room:", err);
      alert("방 생성 중 오류가 발생했습니다.");
    }
  };

  const handleJoin = (id: string, pwd?: string) => {
    if (!id) return alert("방 코드를 입력하세요.");
    setRoomId(id);
    setPassword(pwd || "");
    setInRoom(true);
  };

  const handleLeave = () => {
    setInRoom(false);
    setRoomId("");
    setPassword("");
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      {inRoom ? (
        <Room roomId={roomId} password={password} onLeave={handleLeave} />
      ) : (
        <Landing onCreate={handleCreate} onJoin={handleJoin} />
      )}
    </div>
  );
}
