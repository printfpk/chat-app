import './ContextMenu.css';

function ContextMenu({ show, x, y, isMine, onDeleteForMe, onDeleteForEveryone, onClose }) {
  if (!show) return null;

  return (
    <div 
      className="context-menu"
      style={{ top: y, left: x }}
      onClick={(e) => e.stopPropagation()}
    >
      <button onClick={onDeleteForMe}>Delete for me</button>
      {isMine && (
        <button onClick={onDeleteForEveryone}>Delete for everyone</button>
      )}
    </div>
  );
}

export default ContextMenu;
