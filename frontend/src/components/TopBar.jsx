export function TopBar({ user, activeModule, onChangeModule, onOpenAudit, onLogout, message }) {
  return (
    <section className="card">
      <h1>Sistema de Certificados</h1>
      <p>
        Sesion: {user.full_name} ({user.role})
      </p>
      <div className="toolbar">
        <div className="module-switch">
          <button
            type="button"
            className={activeModule === "students" ? "secondary active" : "secondary"}
            onClick={() => onChangeModule("students")}
          >
            Estudiantes
          </button>
          <button
            type="button"
            className={activeModule === "certificates" ? "secondary active" : "secondary"}
            onClick={() => onChangeModule("certificates")}
          >
            Certificados
          </button>
          {user.role === "admin" && (
            <button
              type="button"
              className={activeModule === "audit" ? "secondary active" : "secondary"}
              onClick={onOpenAudit}
            >
              Auditoria
            </button>
          )}
        </div>
        <button type="button" onClick={onLogout}>
          Cerrar sesion
        </button>
      </div>
      {message && <p className="message">{message}</p>}
    </section>
  );
}
