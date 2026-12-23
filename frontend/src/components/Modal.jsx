// Reusable modal dialog (used for add/edit forms).
export default function Modal({ title, children, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn btn-light" onClick={onClose}>&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
}
