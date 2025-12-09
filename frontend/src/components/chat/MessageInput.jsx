import { useRef } from 'react';
import EmojiPicker from 'emoji-picker-react';
import { EmojiIcon, AttachIcon, SendIcon } from './Icons';
import './MessageInput.css';

function MessageInput({
  inputValue,
  onInputChange,
  onSendMessage,
  onKeyPress,
  selectedUser,
  showEmojiPicker,
  onToggleEmojiPicker,
  onEmojiClick,
  onFileSelect
}) {
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleEmojiClick = (emojiData) => {
    onEmojiClick(emojiData);
    inputRef.current?.focus();
  };

  return (
    <>
      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div className="emoji-picker-container">
          <EmojiPicker onEmojiClick={handleEmojiClick} theme="dark" />
        </div>
      )}

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={onFileSelect}
        accept="image/*,.pdf,.doc,.docx,.txt,.zip,.rar"
      />

      <div className="chat-input-container">
        <button 
          className="emoji-btn"
          onClick={onToggleEmojiPicker}
        >
          <EmojiIcon />
        </button>
        <button 
          className="attach-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Send file or image"
        >
          <AttachIcon />
        </button>
        <input
          ref={inputRef}
          type="text"
          className="chat-input"
          placeholder={`Message ${selectedUser.username}...`}
          value={inputValue}
          onChange={onInputChange}
          onKeyPress={onKeyPress}
        />
        <button
          className="send-button"
          onClick={onSendMessage}
          disabled={inputValue.trim() === ''}
        >
          <SendIcon />
        </button>
      </div>
    </>
  );
}

export default MessageInput;
