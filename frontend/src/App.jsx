import { useEffect, useState } from "react";
import {
  createCertificate,
  createStudent,
  deleteStudent,
  downloadStudentsCsv,
  downloadCertificatePdf,
  getAuditLogs,
  getCertificates,
  getCertificateTypes,
  getStudents,
  login,
  updateCertificate,
  updateStudent
} from "./api";

const STUDENTS_PAGE_SIZE = 10;
const CERTIFICATES_PAGE_SIZE = 10;

const initialForm = {
  full_name: "",
  identification: "",
  program: ""
};

const initialLogin = {
  username: "",
  password: ""
};

const initialCertificateForm = {
  student_id: "",
  certificate_type_id: "",
  purpose: ""
};

const initialCertificateFilters = {
  search: "",
  student_name: "",
  certificate_type_id: "",
  date_from: "",
  date_to: ""
};

export default function App() {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("auth_user");
    return raw ? JSON.parse(raw) : null;
  });
  const [loginForm, setLoginForm] = useState(initialLogin);

  const [students, setStudents] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [studentsTotal, setStudentsTotal] = useState(0);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentPage, setStudentPage] = useState(1);

  const [form, setForm] = useState(initialForm);
  const [editingStudentId, setEditingStudentId] = useState(null);

  const [certificateTypes, setCertificateTypes] = useState([]);
  const [certificateForm, setCertificateForm] = useState(initialCertificateForm);
  const [editingCertificateId, setEditingCertificateId] = useState(null);

  const [certificates, setCertificates] = useState([]);
  const [certificatesTotal, setCertificatesTotal] = useState(0);
  const [certificatePage, setCertificatePage] = useState(1);
  const [certificateFilters, setCertificateFilters] = useState(initialCertificateFilters);

  const [auditLogs, setAuditLogs] = useState([]);

  const [activeModule, setActiveModule] = useState("students");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const studentTotalPages = Math.max(1, Math.ceil(studentsTotal / STUDENTS_PAGE_SIZE));
  const certificateTotalPages = Math.max(1, Math.ceil(certificatesTotal / CERTIFICATES_PAGE_SIZE));

  async function loadStudents(options = {}) {
    const page = options.page ?? studentPage;
    const search = options.search ?? studentSearch;
    const skip = (page - 1) * STUDENTS_PAGE_SIZE;

    try {
      const data = await getStudents({
        search: search || undefined,
        skip,
        limit: STUDENTS_PAGE_SIZE
      });
      setStudents(data.items);
      setStudentsTotal(data.total);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function loadCertificateTypes() {
    try {
      const data = await getCertificateTypes();
      setCertificateTypes(data);
      if (data.length && !certificateForm.certificate_type_id) {
        setCertificateForm((prev) => ({ ...prev, certificate_type_id: String(data[0].id) }));
      }
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function loadStudentOptions() {
    try {
      const data = await getStudents({ skip: 0, limit: 100 });
      setStudentOptions(data.items);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function loadCertificates(options = {}) {
    const page = options.page ?? certificatePage;
    const filters = options.filters ?? certificateFilters;
    const skip = (page - 1) * CERTIFICATES_PAGE_SIZE;

    try {
      const data = await getCertificates({
        search: filters.search || undefined,
        student_name: filters.student_name || undefined,
        certificate_type_id: filters.certificate_type_id || undefined,
        date_from: filters.date_from || undefined,
        date_to: filters.date_to || undefined,
        skip,
        limit: CERTIFICATES_PAGE_SIZE
      });
      setCertificates(data.items);
      setCertificatesTotal(data.total);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function loadAuditLogs() {
    if (!user || user.role !== "admin") return;

    try {
      const data = await getAuditLogs({ skip: 0, limit: 25 });
      setAuditLogs(data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    if (!user) return;

    setStudentPage(1);
    setCertificatePage(1);
    setCertificateFilters(initialCertificateFilters);
    loadStudents({ page: 1, search: "" });
    loadStudentOptions();
    loadCertificateTypes();
    loadCertificates({ page: 1, filters: initialCertificateFilters });
    loadAuditLogs();
  }, [user]);

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const data = await login(loginForm);
      localStorage.setItem("auth_token", data.access_token);
      localStorage.setItem("auth_user", JSON.stringify(data.user));
      setUser(data.user);
      setLoginForm(initialLogin);
      setMessage(`Sesion iniciada como ${data.user.role}`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
    setUser(null);
    setStudents([]);
    setStudentOptions([]);
    setCertificates([]);
    setAuditLogs([]);
    setMessage("Sesion cerrada");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (editingStudentId) {
        await updateStudent(editingStudentId, form);
        setMessage("Estudiante actualizado correctamente");
      } else {
        await createStudent(form);
        setMessage("Estudiante registrado correctamente");
      }
      setForm(initialForm);
      setEditingStudentId(null);
      setStudentPage(1);
      await loadStudents({ page: 1 });
      await loadStudentOptions();
      await loadAuditLogs();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function handleEdit(student) {
    setForm({
      full_name: student.full_name,
      identification: student.identification,
      program: student.program
    });
    setEditingStudentId(student.id);
    setMessage(`Editando estudiante #${student.id}`);
  }

  function handleCancelEdit() {
    setForm(initialForm);
    setEditingStudentId(null);
    setMessage("Edicion cancelada");
  }

  async function handleDelete(student) {
    const accepted = window.confirm(
      `Vas a eliminar a ${student.full_name}. Esta accion tambien eliminara sus certificados. Deseas continuar?`
    );
    if (!accepted) return;

    try {
      await deleteStudent(student.id);
      setMessage("Estudiante eliminado");

      const nextPage = students.length === 1 && studentPage > 1 ? studentPage - 1 : studentPage;
      setStudentPage(nextPage);
      await loadStudents({ page: nextPage });
      await loadStudentOptions();
      await loadCertificates({ page: 1 });
      setCertificatePage(1);
      await loadAuditLogs();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function handleExportStudents() {
    try {
      await downloadStudentsCsv();
      setMessage("CSV de estudiantes descargado");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function handleCreateCertificate(event) {
    event.preventDefault();
    if (!certificateForm.student_id || !certificateForm.certificate_type_id) {
      setMessage("Debes seleccionar estudiante y tipo de certificado");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const payload = {
        student_id: Number(certificateForm.student_id),
        certificate_type_id: Number(certificateForm.certificate_type_id),
        purpose: certificateForm.purpose || null
      };

      if (editingCertificateId) {
        await updateCertificate(editingCertificateId, payload);
        setMessage("Certificado actualizado correctamente");
      } else {
        await createCertificate(payload);
        setMessage("Certificado generado correctamente");
      }

      setEditingCertificateId(null);
      setCertificateForm({ ...initialCertificateForm, certificate_type_id: certificateForm.certificate_type_id });
      setCertificatePage(1);
      await loadCertificates({ page: 1 });
      await loadAuditLogs();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function handleEditCertificate(certificate) {
    setEditingCertificateId(certificate.id);
    setCertificateForm({
      student_id: String(certificate.student_id),
      certificate_type_id: String(certificate.certificate_type_id),
      purpose: certificate.purpose || ""
    });
    setMessage(`Editando certificado #${certificate.id}`);
  }

  function handleCancelCertificateEdit() {
    setEditingCertificateId(null);
    setCertificateForm({ ...initialCertificateForm, certificate_type_id: certificateForm.certificate_type_id });
    setMessage("Edicion de certificado cancelada");
  }

  async function handleFilterCertificates(event) {
    event.preventDefault();
    if (certificateFilters.date_from && certificateFilters.date_to && certificateFilters.date_from > certificateFilters.date_to) {
      setMessage("La fecha Desde no puede ser mayor que la fecha Hasta");
      return;
    }

    setCertificatePage(1);
    await loadCertificates({ page: 1, filters: certificateFilters });
  }

  async function handleDownloadPdf(certificateId) {
    try {
      await downloadCertificatePdf(certificateId);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function handleStudentSearch(event) {
    event.preventDefault();
    setStudentPage(1);
    await loadStudents({ page: 1 });
  }

  async function handleStudentPageChange(nextPage) {
    if (nextPage < 1 || nextPage > studentTotalPages) return;
    setStudentPage(nextPage);
    await loadStudents({ page: nextPage });
  }

  async function handleCertificatePageChange(nextPage) {
    if (nextPage < 1 || nextPage > certificateTotalPages) return;
    setCertificatePage(nextPage);
    await loadCertificates({ page: nextPage });
  }

  if (!user) {
    return (
      <main className="page">
        <section className="card">
          <h1>Sistema de Certificados</h1>
          <p>Inicia sesion para continuar</p>
          <form onSubmit={handleLogin} className="form-grid">
            <label>
              Usuario
              <input
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                required
              />
            </label>
            <label>
              Contrasena
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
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

  const canEditStudents = user.role === "admin" || user.role === "administrativo";
  const canDeleteStudents = user.role === "admin";
  const canIssueCertificates = user.role === "admin" || user.role === "administrativo";

  return (
    <main className="page">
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
              onClick={() => setActiveModule("students")}
            >
              Estudiantes
            </button>
            <button
              type="button"
              className={activeModule === "certificates" ? "secondary active" : "secondary"}
              onClick={() => setActiveModule("certificates")}
            >
              Certificados
            </button>
            {user.role === "admin" && (
              <button
                type="button"
                className={activeModule === "audit" ? "secondary active" : "secondary"}
                onClick={async () => {
                  setActiveModule("audit");
                  await loadAuditLogs();
                }}
              >
                Auditoria
              </button>
            )}
          </div>
          <button type="button" onClick={handleLogout}>Cerrar sesion</button>
        </div>

        {message && <p className="message">{message}</p>}
      </section>

      {activeModule === "students" && (
        <section className="card">
          <h2>Estudiantes registrados</h2>

          <form className="search-inline" onSubmit={handleStudentSearch}>
            <input
              placeholder="Busqueda global: nombre, identificacion o programa"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
            />
            <button type="submit" className="secondary">Buscar</button>
            <button
              type="button"
              className="secondary"
              onClick={async () => {
                setStudentSearch("");
                setStudentPage(1);
                await loadStudents({ page: 1, search: "" });
              }}
            >
              Limpiar
            </button>
          </form>

          <div className="actions-inline">
            <button type="button" className="secondary" onClick={handleExportStudents}>
              Exportar CSV
            </button>
          </div>

          {canEditStudents && (
            <form onSubmit={handleSubmit} className="form-grid">
              <label>
                Nombre completo
                <input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  required
                  minLength={3}
                />
              </label>

              <label>
                Identificacion
                <input
                  value={form.identification}
                  onChange={(e) => setForm({ ...form, identification: e.target.value })}
                  required
                  minLength={5}
                />
              </label>

              <label>
                Programa
                <input
                  value={form.program}
                  onChange={(e) => setForm({ ...form, program: e.target.value })}
                  required
                  minLength={3}
                />
              </label>

              <button type="submit" disabled={loading}>
                {loading ? "Guardando..." : editingStudentId ? "Guardar cambios" : "Registrar estudiante"}
              </button>

              {editingStudentId && (
                <button type="button" className="secondary" onClick={handleCancelEdit}>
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
                        <button type="button" className="secondary" onClick={() => handleEdit(student)}>
                          Editar
                        </button>
                        {canDeleteStudents ? (
                          <button type="button" className="danger" onClick={() => handleDelete(student)}>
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
            <button type="button" className="secondary" disabled={studentPage <= 1} onClick={() => handleStudentPageChange(studentPage - 1)}>
              Anterior
            </button>
            <span>
              Pagina {studentPage} de {studentTotalPages} ({studentsTotal} registros)
            </span>
            <button type="button" className="secondary" disabled={studentPage >= studentTotalPages} onClick={() => handleStudentPageChange(studentPage + 1)}>
              Siguiente
            </button>
          </div>

        </section>
      )}

      {activeModule === "certificates" && (
        <>
          <section className="card">
            <h2>{editingCertificateId ? "Editar certificado" : "Generar certificado"}</h2>
            {canIssueCertificates ? (
              <form onSubmit={handleCreateCertificate} className="form-grid">
                <label>
                  Estudiante
                  <select
                    value={certificateForm.student_id}
                    onChange={(e) => setCertificateForm({ ...certificateForm, student_id: e.target.value })}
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
                    onChange={(e) =>
                      setCertificateForm({ ...certificateForm, certificate_type_id: e.target.value })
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
                    onChange={(e) => setCertificateForm({ ...certificateForm, purpose: e.target.value })}
                    maxLength={255}
                  />
                </label>

                <button type="submit" disabled={loading}>
                  {loading
                    ? "Guardando..."
                    : editingCertificateId
                      ? "Guardar cambios"
                      : "Generar certificado"}
                </button>

                {editingCertificateId && (
                  <button type="button" className="secondary" onClick={handleCancelCertificateEdit}>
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
            <form className="filter-grid" onSubmit={handleFilterCertificates}>
              <label>
                Busqueda global
                <input
                  placeholder="Nombre, identificacion, programa, tipo, usuario..."
                  value={certificateFilters.search}
                  onChange={(e) => setCertificateFilters({ ...certificateFilters, search: e.target.value })}
                />
              </label>

              <label>
                Nombre estudiante
                <input
                  value={certificateFilters.student_name}
                  onChange={(e) =>
                    setCertificateFilters({ ...certificateFilters, student_name: e.target.value })
                  }
                />
              </label>

              <label>
                Tipo
                <select
                  value={certificateFilters.certificate_type_id}
                  onChange={(e) =>
                    setCertificateFilters({ ...certificateFilters, certificate_type_id: e.target.value })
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
                  onChange={(e) => setCertificateFilters({ ...certificateFilters, date_from: e.target.value })}
                />
              </label>

              <label>
                Hasta
                <input
                  type="date"
                  value={certificateFilters.date_to}
                  onChange={(e) => setCertificateFilters({ ...certificateFilters, date_to: e.target.value })}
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
                        <button type="button" onClick={() => handleDownloadPdf(certificate.id)}>
                          Descargar
                        </button>
                        {canIssueCertificates && (
                          <button type="button" className="secondary" onClick={() => handleEditCertificate(certificate)}>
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
              <button type="button" className="secondary" disabled={certificatePage <= 1} onClick={() => handleCertificatePageChange(certificatePage - 1)}>
                Anterior
              </button>
              <span>
                Pagina {certificatePage} de {certificateTotalPages} ({certificatesTotal} registros)
              </span>
              <button type="button" className="secondary" disabled={certificatePage >= certificateTotalPages} onClick={() => handleCertificatePageChange(certificatePage + 1)}>
                Siguiente
              </button>
            </div>
          </section>
        </>
      )}

      {activeModule === "audit" && user.role === "admin" && (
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
      )}
    </main>
  );
}
