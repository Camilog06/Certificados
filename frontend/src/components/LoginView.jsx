export function LoginView({ loginForm, onChange, onSubmit, loading, message }) {
  return (
    <main className="page">
      <section className="card">
        <h1>Sistema de Certificados</h1>
        <p>Inicia sesion para continuar</p>
        <form onSubmit={onSubmit} className="form-grid">
          <label>
            Usuario
            <input
              value={loginForm.username}
              onChange={(event) => onChange({ ...loginForm, username: event.target.value })}
              required
            />
          </label>
          <label>
            Contrasena
            <input
              type="password"
              value={loginForm.password}
              onChange={(event) => onChange({ ...loginForm, password: event.target.value })}
              required
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? "Ingresando..." : "Ingresar"}
          </button>
        </form>
        {message && <p className="message">{message}</p>}
      </section>
    </main>
  );
}
