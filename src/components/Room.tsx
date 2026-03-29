import React, { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { v4 as uuidv4 } from "uuid";
import { VideoPlayer } from "./VideoPlayer";
import { Chat } from "./Chat";
import { ChatMessage, PeerConnection, UserMediaStatus } from "../types";
import { Camera, CameraOff, Mic, MicOff, LogOut, Share2, Users } from "lucide-react";

interface RoomProps {
  roomId: string;
  password?: string;
  onLeave: () => void;
}

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export const Room: React.FC<RoomProps> = ({ roomId, password, onLeave }) => {
  const [userId] = useState(uuidv4());
  const [hostId, setHostId] = useState<string | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [peers, setPeers] = useState<Map<string, PeerConnection>>(new Map());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [remoteMediaStatus, setRemoteMediaStatus] = useState<Map<string, boolean>>(new Map());
  
  const socketRef = useRef<Socket | null>(null);
  const peersRef = useRef<Map<string, PeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const initMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setLocalStream(stream);
        localStreamRef.current = stream;
        connectSocket();
      } catch (err) {
        console.error("Error accessing media devices:", err);
        alert("카메라와 마이크 권한이 필요합니다.");
        onLeave();
      }
    };

    initMedia();

    return () => {
      socketRef.current?.disconnect();
      peersRef.current.forEach((peer) => peer.pc.close());
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const connectSocket = () => {
    socketRef.current = io();
    const socket = socketRef.current;

    socket.emit("join-room", { roomId, password, userId });

    socket.on("room-info", ({ hostId }) => {
      setHostId(hostId);
    });

    socket.on("user-joined", async ({ userId: newUserId }) => {
      console.log("User joined:", newUserId);
      const pc = createPeerConnection(newUserId, true);
      peersRef.current.set(newUserId, { userId: newUserId, pc });
      setPeers(new Map(peersRef.current));
    });

    socket.on("offer", async ({ from, offer }) => {
      console.log("Received offer from:", from);
      const pc = createPeerConnection(from, false);
      peersRef.current.set(from, { userId: from, pc });
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("answer", { to: from, answer, from: userId });
      setPeers(new Map(peersRef.current));
    });

    socket.on("answer", async ({ from, answer }) => {
      console.log("Received answer from:", from);
      const peer = peersRef.current.get(from);
      if (peer) {
        await peer.pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    socket.on("ice-candidate", async ({ from, candidate }) => {
      const peer = peersRef.current.get(from);
      if (peer) {
        await peer.pc.addIceCandidate(new RTCIceCandidate(candidate));
      }
    });

    socket.on("user-left", ({ userId: leftUserId }) => {
      const peer = peersRef.current.get(leftUserId);
      if (peer) {
        peer.pc.close();
        peersRef.current.delete(leftUserId);
        setPeers(new Map(peersRef.current));
      }
    });

    socket.on("media-status-update", ({ userId: senderId, videoEnabled: isVideoOn }) => {
      setRemoteMediaStatus((prev) => {
        const next = new Map(prev);
        next.set(senderId, isVideoOn);
        return next;
      });
    });

    socket.on("receive-message", (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("error", (msg) => {
      alert(msg);
      onLeave();
    });
  };

  const createPeerConnection = (targetUserId: string, isInitiator: boolean) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit("ice-candidate", {
          to: targetUserId,
          candidate: event.candidate,
          from: userId,
        });
      }
    };

    pc.ontrack = (event) => {
      console.log("Received remote track from:", targetUserId);
      const peer = peersRef.current.get(targetUserId);
      if (peer) {
        peer.stream = event.streams[0];
        setPeers(new Map(peersRef.current));
      }
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    if (isInitiator) {
      pc.onnegotiationneeded = async () => {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socketRef.current?.emit("offer", {
            to: targetUserId,
            offer,
            from: userId,
          });
        } catch (err) {
          console.error("Error creating offer:", err);
        }
      };
    }

    return pc;
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      videoTrack.enabled = !videoTrack.enabled;
      setVideoEnabled(videoTrack.enabled);
      socketRef.current?.emit("media-status", { roomId, userId, videoEnabled: videoTrack.enabled });
    }
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      audioTrack.enabled = !audioTrack.enabled;
      setAudioEnabled(audioTrack.enabled);
    }
  };

  const sendMessage = (message: string) => {
    socketRef.current?.emit("send-message", {
      roomId,
      message,
      senderId: userId,
      senderName: userId.slice(0, 4),
    });
  };

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    alert("방 코드가 복사되었습니다: " + roomId);
  };

  // 비디오가 켜진 참여자만 필터링 (본인 포함)
  const isLocalVideoActive = videoEnabled;

  const hostPeer = hostId === userId ? { userId, stream: localStream } : peers.get(hostId || "");
  
  const allPeers = Array.from(peers.values()) as PeerConnection[];
  const otherPeers: PeerConnection[] = allPeers.filter(p => p.userId !== hostId && remoteMediaStatus.get(p.userId) !== false);
  
  // 만약 본인이 호스트가 아니고 비디오가 켜져있다면 otherPeers에 추가
  if (hostId !== userId && isLocalVideoActive) {
    otherPeers.push({ userId, pc: {} as RTCPeerConnection, stream: localStream || undefined });
  }

  return (
    <div className="flex flex-col h-screen bg-neutral-900 text-white font-sans overflow-hidden">
      {/* 상단 바 */}
      <div className="h-16 bg-neutral-800 border-b border-neutral-700 flex items-center justify-between px-6 z-10">
        <div className="flex items-center gap-4">
          <div className="bg-orange-600 p-2 rounded-lg">
            <Camera size={20} />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">PetCam Monitoring</h1>
            <p className="text-xs text-neutral-400">Room: <span className="text-orange-400 font-mono">{roomId}</span></p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={copyRoomId} className="p-2 hover:bg-neutral-700 rounded-full transition-colors" title="방 코드 복사">
            <Share2 size={20} />
          </button>
          <div className="flex items-center gap-1 bg-neutral-700 px-3 py-1 rounded-full text-xs">
            <Users size={14} />
            <span>{peers.size + 1}</span>
          </div>
          <button onClick={onLeave} className="ml-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-xl text-sm font-bold flex items-center gap-2 transition-all">
            <LogOut size={18} /> 나가기
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* 메인 비디오 영역 (2/3) */}
        <div className="flex-[2] p-4 bg-neutral-900 flex flex-col gap-4 overflow-hidden">
          <div className="flex-1 relative">
            {hostPeer && (hostId === userId ? isLocalVideoActive : remoteMediaStatus.get(hostId!) !== false) ? (
              <VideoPlayer 
                stream={(hostPeer as PeerConnection).stream || null} 
                isHost={true} 
                userName={hostId === userId ? "나 (호스트)" : `호스트 (${hostId?.slice(0,4)})`}
                isMuted={hostId === userId}
              />
            ) : (
              <div className="w-full h-full bg-neutral-800 rounded-3xl flex flex-col items-center justify-center border-2 border-dashed border-neutral-700">
                <div className="w-20 h-20 bg-neutral-700 rounded-full flex items-center justify-center mb-4">
                  <CameraOff size={40} className="text-neutral-500" />
                </div>
                <p className="text-neutral-500 font-medium">호스트의 카메라가 꺼져 있습니다.</p>
              </div>
            )}
          </div>

          {/* 하단 컨트롤러 */}
          <div className="h-20 flex items-center justify-center gap-4">
            <button
              onClick={toggleVideo}
              className={`p-4 rounded-2xl transition-all shadow-lg ${videoEnabled ? "bg-white text-neutral-900" : "bg-red-600 text-white"}`}
            >
              {videoEnabled ? <Camera size={24} /> : <CameraOff size={24} />}
            </button>
            <button
              onClick={toggleAudio}
              className={`p-4 rounded-2xl transition-all shadow-lg ${audioEnabled ? "bg-white text-neutral-900" : "bg-red-600 text-white"}`}
            >
              {audioEnabled ? <Mic size={24} /> : <MicOff size={24} />}
            </button>
          </div>
        </div>

        {/* 사이드바 영역 (1/3) */}
        <div className="flex-1 flex flex-col border-l border-neutral-800">
          {/* 참여자 그리드 (상단 1/2) */}
          <div className="flex-1 p-4 overflow-y-auto bg-neutral-900/50">
            <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Users size={14} /> 참여자 목록 ({otherPeers.length})
            </h3>
            <div className="grid grid-cols-1 gap-4">
              {otherPeers.map((peer) => (
                <div key={peer.userId} className="aspect-video">
                  <VideoPlayer 
                    stream={peer.stream || null} 
                    userName={peer.userId === userId ? "나" : `참여자 (${peer.userId.slice(0,4)})`}
                    isMuted={peer.userId === userId}
                  />
                </div>
              ))}
              {otherPeers.length === 0 && (
                <div className="py-12 text-center border-2 border-dashed border-neutral-800 rounded-3xl">
                  <p className="text-neutral-600 text-sm">카메라를 켠 참여자가 없습니다.</p>
                </div>
              )}
            </div>
          </div>

          {/* 채팅 (하단 1/2) */}
          <div className="h-[40%]">
            <Chat messages={messages} onSendMessage={sendMessage} currentUserId={userId} />
          </div>
        </div>
      </div>
    </div>
  );
};
