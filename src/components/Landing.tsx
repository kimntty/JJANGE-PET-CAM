import React, { useState } from "react";
import { Camera, Lock, Unlock, Plus, LogIn } from "lucide-react";

interface LandingProps {
  onJoin: (roomId: string, password?: string) => void;
  onCreate: (password?: string) => void;
}

export const Landing: React.FC<LandingProps> = ({ onJoin, onCreate }) => {
  const [roomId, setRoomId] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordProtected, setIsPasswordProtected] = useState(false);
  const [newRoomPassword, setNewRoomPassword] = useState("");

  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4 font-sans">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* 방 생성 섹션 */}
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-neutral-200 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mb-6">
            <Camera className="text-orange-600" size={32} />
          </div>
          <h2 className="text-3xl font-bold text-neutral-900 mb-2">새로운 홈캠 시작</h2>
          <p className="text-neutral-500 mb-8">반려견을 위한 안전한 모니터링 방을 만드세요.</p>
          
          <div className="w-full space-y-4 mb-8">
            <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-2xl border border-neutral-200">
              <div className="flex items-center gap-3">
                {isPasswordProtected ? <Lock size={20} className="text-orange-600" /> : <Unlock size={20} className="text-neutral-400" />}
                <span className="font-medium text-neutral-700">비밀번호 설정</span>
              </div>
              <button 
                onClick={() => setIsPasswordProtected(!isPasswordProtected)}
                className={`w-12 h-6 rounded-full transition-colors relative ${isPasswordProtected ? 'bg-orange-500' : 'bg-neutral-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${isPasswordProtected ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
            
            {isPasswordProtected && (
              <input
                type="password"
                placeholder="비밀번호를 입력하세요"
                className="w-full p-4 bg-neutral-50 rounded-2xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all"
                value={newRoomPassword}
                onChange={(e) => setNewRoomPassword(e.target.value)}
              />
            )}
          </div>
          
          <button
            onClick={() => onCreate(isPasswordProtected ? newRoomPassword : undefined)}
            className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-orange-200 transition-all flex items-center justify-center gap-2"
          >
            <Plus size={24} /> 방 만들기
          </button>
        </div>

        {/* 방 입장 섹션 */}
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-neutral-200 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-6">
            <LogIn className="text-blue-600" size={32} />
          </div>
          <h2 className="text-3xl font-bold text-neutral-900 mb-2">기존 방 입장</h2>
          <p className="text-neutral-500 mb-8">공유받은 방 코드를 입력하여 접속하세요.</p>
          
          <div className="w-full space-y-4 mb-8">
            <input
              type="text"
              placeholder="방 코드 (8자리)"
              className="w-full p-4 bg-neutral-50 rounded-2xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all uppercase tracking-widest font-mono text-center text-xl"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value.toUpperCase())}
              maxLength={8}
            />
            <input
              type="password"
              placeholder="비밀번호 (필요한 경우)"
              className="w-full p-4 bg-neutral-50 rounded-2xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          
          <button
            onClick={() => onJoin(roomId, password)}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2"
          >
            입장하기
          </button>
        </div>

      </div>
    </div>
  );
};
