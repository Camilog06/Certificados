export function AuditModule({ auditLogs }) {
  return (
    <section className="card audit-box">
      <h2>Auditoria basica</h2>
      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Accion</th>
            <th>Entidad</th>
            <th>Detalle</th>
            <th>Usuario</th>
          </tr>
        </thead>
        <tbody>
          {auditLogs.map((item) => (
            <tr key={item.id}>
              <td>{new Date(item.created_at).toLocaleDateString("es-CO")}</td>
              <td>{item.action}</td>
              <td>{item.entity_type}</td>
              <td>{item.description}</td>
              <td>{item.performed_by_username || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
