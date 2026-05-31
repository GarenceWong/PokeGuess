interface Props {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function QuitModal({ open, onCancel, onConfirm }: Props) {
  return (
    <div
      className={`modal-overlay${open ? ' open' : ''}`}
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="modal-card">
        <div className="modal-top-bar" />
        <div className="modal-icon">⚠</div>
        <div className="modal-title">QUIT GAME?</div>
        <div className="modal-body">Your current progress and score will be lost. Are you sure?</div>
        <div className="modal-btn-row">
          <button className="modal-cancel" onClick={onCancel}>KEEP PLAYING</button>
          <button className="modal-confirm" onClick={onConfirm}>QUIT</button>
        </div>
      </div>
    </div>
  );
}
