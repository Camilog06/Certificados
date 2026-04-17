export function CertificatesModule({
  canIssueCertificates,
  editingCertificateId,
  certificateForm,
  setCertificateForm,
  studentOptions,
  certificateTypes,
  loading,
  onSubmitCertificate,
  onCancelCertificateEdit,
  certificateFilters,
  setCertificateFilters,
  onFilterCertificates,
  certificates,
  onDownloadPdf,
  onEditCertificate,
  certificatePage,
  certificateTotalPages,
  certificatesTotal,
  onPageChange
}) {
  return (
    <>
      <section className="card">
        <h2>{editingCertificateId ? "Editar certificado" : "Generar certificado"}</h2>
        {canIssueCertificates ? (
          <form onSubmit={onSubmitCertificate} className="form-grid">
            <label>
              Estudiante
              <select
                value={certificateForm.student_id}
                onChange={(event) =>
                  setCertificateForm({ ...certificateForm, student_id: event.target.value })
                }
                required
              >
                <option value="">Selecciona un estudiante</option>
                {studentOptions.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.full_name} - {student.identification}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Tipo de certificado
              <select
                value={certificateForm.certificate_type_id}
                onChange={(event) =>
                  setCertificateForm({ ...certificateForm, certificate_type_id: event.target.value })
                }
                required
              >
                <option value="">Selecciona un tipo</option>
                {certificateTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Motivo (opcional)
              <input
                value={certificateForm.purpose}
                onChange={(event) =>
                  setCertificateForm({ ...certificateForm, purpose: event.target.value })
                }
                maxLength={255}
              />
            </label>

            <button type="submit" disabled={loading}>
              {loading ? "Guardando..." : editingCertificateId ? "Guardar cambios" : "Generar certificado"}
            </button>

            {editingCertificateId && (
              <button type="button" className="secondary" onClick={onCancelCertificateEdit}>
                Cancelar edicion
              </button>
            )}
          </form>
        ) : (
          <p className="message">Tu rol no puede emitir certificados, solo consultar historial.</p>
        )}
      </section>

      <section className="card">
        <h2>Historial de certificados</h2>
        <form className="filter-grid" onSubmit={onFilterCertificates}>
          <label>
            Busqueda global
            <input
              placeholder="Nombre, identificacion, programa, tipo, usuario..."
              value={certificateFilters.search}
              onChange={(event) =>
                setCertificateFilters({ ...certificateFilters, search: event.target.value })
              }
            />
          </label>

          <label>
            Nombre estudiante
            <input
              value={certificateFilters.student_name}
              onChange={(event) =>
                setCertificateFilters({ ...certificateFilters, student_name: event.target.value })
              }
            />
          </label>

          <label>
            Tipo
            <select
              value={certificateFilters.certificate_type_id}
              onChange={(event) =>
                setCertificateFilters({ ...certificateFilters, certificate_type_id: event.target.value })
              }
            >
              <option value="">Todos</option>
              {certificateTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Desde
            <input
              type="date"
              value={certificateFilters.date_from}
              onChange={(event) =>
                setCertificateFilters({ ...certificateFilters, date_from: event.target.value })
              }
            />
          </label>

          <label>
            Hasta
            <input
              type="date"
              value={certificateFilters.date_to}
              onChange={(event) =>
                setCertificateFilters({ ...certificateFilters, date_to: event.target.value })
              }
            />
          </label>

          <button type="submit">Aplicar filtros</button>
        </form>

        <table>
          <thead>
            <tr>
              <th>Estudiante</th>
              <th>Tipo</th>
              <th>Emitido por</th>
              <th>Fecha</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {certificates.map((certificate) => (
              <tr key={certificate.id}>
                <td>{certificate.student_name}</td>
                <td>{certificate.certificate_type_name}</td>
                <td>{certificate.issued_by_username}</td>
                <td>{new Date(certificate.created_at).toLocaleDateString("es-CO")}</td>
                <td>
                  <div className="row-actions">
                    <button type="button" onClick={() => onDownloadPdf(certificate.id)}>
                      Descargar
                    </button>
                    {canIssueCertificates && (
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => onEditCertificate(certificate)}
                      >
                        Editar
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pagination">
          <button
            type="button"
            className="secondary"
            disabled={certificatePage <= 1}
            onClick={() => onPageChange(certificatePage - 1)}
          >
            Anterior
          </button>
          <span>
            Pagina {certificatePage} de {certificateTotalPages} ({certificatesTotal} registros)
          </span>
          <button
            type="button"
            className="secondary"
            disabled={certificatePage >= certificateTotalPages}
            onClick={() => onPageChange(certificatePage + 1)}
          >
            Siguiente
          </button>
        </div>
      </section>
    </>
  );
}
