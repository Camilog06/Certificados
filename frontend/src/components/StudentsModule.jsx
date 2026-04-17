export function StudentsModule({
  students,
  studentsTotal,
  studentPage,
  studentTotalPages,
  studentSearch,
  onChangeSearch,
  onSubmitSearch,
  onClearSearch,
  canEditStudents,
  canDeleteStudents,
  form,
  onChangeForm,
  loading,
  editingStudentId,
  onSubmitForm,
  onCancelEdit,
  onEdit,
  onDelete,
  onExport,
  onPageChange
}) {
  return (
    <section className="card">
      <h2>Estudiantes registrados</h2>

      <form className="search-inline" onSubmit={onSubmitSearch}>
        <input
          placeholder="Busqueda global: nombre, identificacion o programa"
          value={studentSearch}
          onChange={(event) => onChangeSearch(event.target.value)}
        />
        <button type="submit" className="secondary">Buscar</button>
        <button type="button" className="secondary" onClick={onClearSearch}>
          Limpiar
        </button>
      </form>

      <div className="actions-inline">
        <button type="button" className="secondary" onClick={onExport}>
          Exportar CSV
        </button>
      </div>

      {canEditStudents && (
        <form onSubmit={onSubmitForm} className="form-grid">
          <label>
            Nombre completo
            <input
              value={form.full_name}
              onChange={(event) => onChangeForm({ ...form, full_name: event.target.value })}
              required
              minLength={3}
            />
          </label>

          <label>
            Identificacion
            <input
              value={form.identification}
              onChange={(event) => onChangeForm({ ...form, identification: event.target.value })}
              required
              minLength={5}
            />
          </label>

          <label>
            Programa
            <input
              value={form.program}
              onChange={(event) => onChangeForm({ ...form, program: event.target.value })}
              required
              minLength={3}
            />
          </label>

          <button type="submit" disabled={loading}>
            {loading ? "Guardando..." : editingStudentId ? "Guardar cambios" : "Registrar estudiante"}
          </button>

          {editingStudentId && (
            <button type="button" className="secondary" onClick={onCancelEdit}>
              Cancelar edicion
            </button>
          )}
        </form>
      )}

      {!canEditStudents && <p className="message">Tu rol es de solo lectura para estudiantes.</p>}

      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Identificacion</th>
            <th>Programa</th>
            <th>Accion</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td>{student.full_name}</td>
              <td>{student.identification}</td>
              <td>{student.program}</td>
              <td>
                {canEditStudents ? (
                  <div className="row-actions">
                    <button type="button" className="secondary" onClick={() => onEdit(student)}>
                      Editar
                    </button>
                    {canDeleteStudents ? (
                      <button type="button" className="danger" onClick={() => onDelete(student)}>
                        Eliminar
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <span>-</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="pagination">
        <button
          type="button"
          className="secondary"
          disabled={studentPage <= 1}
          onClick={() => onPageChange(studentPage - 1)}
        >
          Anterior
        </button>
        <span>
          Pagina {studentPage} de {studentTotalPages} ({studentsTotal} registros)
        </span>
        <button
          type="button"
          className="secondary"
          disabled={studentPage >= studentTotalPages}
          onClick={() => onPageChange(studentPage + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  );
}
