export interface UserMediaStatus {
  userId: string;
  videoEnabled: boolean;
  audioEnabled: boolean;
}

export interface ChatMessage {
  message: string;
  senderId: string;
  senderName: string;
  timestamp: number;
}

export interface PeerConnection {
  userId: string;
  pc: RTCPeerConnection;
  stream?: MediaStream;
}
