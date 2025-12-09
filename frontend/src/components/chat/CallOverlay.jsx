import { PhoneIcon, EndCallIcon } from './Icons';
import './CallOverlay.css';

function CallOverlay({
  callState,
  callType,
  selectedUser,
  localVideoRef,
  remoteVideoRef,
  onAcceptCall,
  onRejectCall,
  onEndCall
}) {
  if (!callState) return null;

  return (
    <div className="call-overlay">
      <div className="call-container">
        {callState === 'incoming' && (
          <div className="incoming-call">
            <div className="caller-avatar">
              {selectedUser.username.charAt(0).toUpperCase()}
            </div>
            <h3>{selectedUser.username}</h3>
            <p>Incoming {callType} call...</p>
            <div className="call-actions">
              <button className="accept-call" onClick={onAcceptCall}>
                <PhoneIcon size={28} />
              </button>
              <button className="reject-call" onClick={onRejectCall}>
                <EndCallIcon size={28} />
              </button>
            </div>
          </div>
        )}

        {callState === 'calling' && (
          <div className="calling">
            <div className="caller-avatar">
              {selectedUser.username.charAt(0).toUpperCase()}
            </div>
            <h3>Calling {selectedUser.username}...</h3>
            <button className="end-call" onClick={onEndCall}>
              <EndCallIcon size={28} />
            </button>
          </div>
        )}

        {callState === 'connected' && (
          <div className="connected-call">
            <div className="video-container">
              {callType === 'video' && (
                <>
                  <video 
                    ref={remoteVideoRef} 
                    autoPlay 
                    playsInline
                    className="remote-video"
                  />
                  <video 
                    ref={localVideoRef} 
                    autoPlay 
                    playsInline 
                    muted
                    className="local-video"
                  />
                </>
              )}
              {callType === 'audio' && (
                <div className="audio-call-ui">
                  <div className="caller-avatar large">
                    {selectedUser.username.charAt(0).toUpperCase()}
                  </div>
                  <h3>{selectedUser.username}</h3>
                  <p>Call connected</p>
                  <audio ref={remoteVideoRef} autoPlay />
                </div>
              )}
            </div>
            <button className="end-call" onClick={onEndCall}>
              <EndCallIcon size={28} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default CallOverlay;
