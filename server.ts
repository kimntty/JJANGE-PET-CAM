import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { v4 as uuidv4 } from "uuid";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  const PORT = 3000;

  // 방 정보를 저장할 인메모리 저장소
  const rooms = new Map<string, { hostId: string; password?: string; users: Set<string> }>();

  app.use(express.json());

  // API: 방 생성
  app.post("/api/rooms", (req, res) => {
    const { password } = req.body;
    const roomId = uuidv4().slice(0, 8);
    rooms.set(roomId, { hostId: "", password, users: new Set() });
    res.json({ roomId });
  });

  // API: 방 정보 확인 (비밀번호 여부 등)
  app.get("/api/rooms/:roomId", (req, res) => {
    const room = rooms.get(req.params.roomId);
    if (!room) return res.status(404).json({ error: "Room not found" });
    res.json({ hasPassword: !!room.password });
  });

  // Socket.io 로직
  io.on("connection", (socket) => {
    socket.on("join-room", ({ roomId, password, userId }) => {
      const room = rooms.get(roomId);
      if (!room) {
        socket.emit("error", "방이 존재하지 않습니다.");
        return;
      }

      if (room.password && room.password !== password) {
        socket.emit("error", "비밀번호가 틀렸습니다.");
        return;
      }

      // 첫 번째 입장자를 호스트로 설정
      if (room.users.size === 0) {
        room.hostId = userId;
      }

      room.users.add(userId);
      socket.join(roomId);

      // 본인에게 호스트 정보 전달
      socket.emit("room-info", { hostId: room.hostId });

      // 다른 참여자들에게 새 참여자 알림
      socket.to(roomId).emit("user-joined", { userId });

      socket.on("disconnect", () => {
        room.users.delete(userId);
        if (room.users.size === 0) {
          rooms.delete(roomId);
        } else if (room.hostId === userId) {
          // 호스트가 나가면 다음 사람을 호스트로 (간단한 로직)
          room.hostId = Array.from(room.users)[0];
          io.to(roomId).emit("room-info", { hostId: room.hostId });
        }
        socket.to(roomId).emit("user-left", { userId });
      });

      // WebRTC 시그널링
      socket.on("offer", ({ to, offer, from }) => {
        io.to(to).emit("offer", { from, offer });
      });

      socket.on("answer", ({ to, answer, from }) => {
        io.to(to).emit("answer", { from, answer });
      });

      socket.on("ice-candidate", ({ to, candidate, from }) => {
        io.to(to).emit("ice-candidate", { from, candidate });
      });

      // 미디어 상태 공유 (카메라 On/Off)
      socket.on("media-status", ({ roomId, userId, videoEnabled }) => {
        socket.to(roomId).emit("media-status-update", { userId, videoEnabled });
      });

      // 채팅
      socket.on("send-message", ({ roomId, message, senderId, senderName }) => {
        io.to(roomId).emit("receive-message", { message, senderId, senderName, timestamp: Date.now() });
      });
    });
  });

  // Vite 미들웨어 설정
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
