import { useEffect, useState } from "react";
import {
  createCertificate,
  createStudent,
  deleteStudent,
  downloadCertificatePdf,
  downloadStudentsCsv,
  getAuditLogs,
  getCertificates,
  getCertificateTypes,
  getStudents,
  login,
  updateCertificate,
  updateStudent
} from "./api";
import {
  CERTIFICATES_PAGE_SIZE,
  initialCertificateFilters,
  initialCertificateForm,
  initialLoginForm,
  initialStudentForm,
  STUDENTS_PAGE_SIZE
} from "./constants/app";
import { LoginView } from "./components/LoginView";
import { TopBar } from "./components/TopBar";
import { StudentsModule } from "./components/StudentsModule";
import { CertificatesModule } from "./components/CertificatesModule";
import { AuditModule } from "./components/AuditModule";
import { clearAuthSession, getStoredUser, setAuthSession } from "./utils/authStorage";

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [loginForm, setLoginForm] = useState(initialLoginForm);

  const [students, setStudents] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [studentsTotal, setStudentsTotal] = useState(0);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentPage, setStudentPage] = useState(1);

  const [form, setForm] = useState(initialStudentForm);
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
      setAuthSession({ token: data.access_token, user: data.user });
      setUser(data.user);
      setLoginForm(initialLoginForm);
      setMessage(`Sesion iniciada como ${data.user.role}`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setStudents([]);
    setStudentOptions([]);
    setCertificates([]);
    setAuditLogs([]);
    setMessage("Sesion cerrada");
  }

  async function handleSubmitStudent(event) {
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
      setForm(initialStudentForm);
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

  function handleEditStudent(student) {
    setForm({
      full_name: student.full_name,
      identification: student.identification,
      program: student.program
    });
    setEditingStudentId(student.id);
    setMessage(`Editando estudiante #${student.id}`);
  }

  function handleCancelStudentEdit() {
    setForm(initialStudentForm);
    setEditingStudentId(null);
    setMessage("Edicion cancelada");
  }

  async function handleDeleteStudent(student) {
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

  async function handleClearStudentSearch() {
    setStudentSearch("");
    setStudentPage(1);
    await loadStudents({ page: 1, search: "" });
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

  async function handleOpenAudit() {
    setActiveModule("audit");
    await loadAuditLogs();
  }

  if (!user) {
    return (
      <LoginView
        loginForm={loginForm}
        onChange={setLoginForm}
        onSubmit={handleLogin}
        loading={loading}
        message={message}
      />
    );
  }

  const canEditStudents = user.role === "admin" || user.role === "administrativo";
  const canDeleteStudents = user.role === "admin";
  const canIssueCertificates = user.role === "admin" || user.role === "administrativo";

  return (
    <main className="page">
      <TopBar
        user={user}
        activeModule={activeModule}
        onChangeModule={setActiveModule}
        onOpenAudit={handleOpenAudit}
        onLogout={handleLogout}
        message={message}
      />

      {activeModule === "students" && (
        <StudentsModule
          students={students}
          studentsTotal={studentsTotal}
          studentPage={studentPage}
          studentTotalPages={studentTotalPages}
          studentSearch={studentSearch}
          onChangeSearch={setStudentSearch}
          onSubmitSearch={handleStudentSearch}
          onClearSearch={handleClearStudentSearch}
          canEditStudents={canEditStudents}
          canDeleteStudents={canDeleteStudents}
          form={form}
          onChangeForm={setForm}
          loading={loading}
          editingStudentId={editingStudentId}
          onSubmitForm={handleSubmitStudent}
          onCancelEdit={handleCancelStudentEdit}
          onEdit={handleEditStudent}
          onDelete={handleDeleteStudent}
          onExport={handleExportStudents}
          onPageChange={handleStudentPageChange}
        />
      )}

      {activeModule === "certificates" && (
        <CertificatesModule
          canIssueCertificates={canIssueCertificates}
          editingCertificateId={editingCertificateId}
          certificateForm={certificateForm}
          setCertificateForm={setCertificateForm}
          studentOptions={studentOptions}
          certificateTypes={certificateTypes}
          loading={loading}
          onSubmitCertificate={handleCreateCertificate}
          onCancelCertificateEdit={handleCancelCertificateEdit}
          certificateFilters={certificateFilters}
          setCertificateFilters={setCertificateFilters}
          onFilterCertificates={handleFilterCertificates}
          certificates={certificates}
          onDownloadPdf={handleDownloadPdf}
          onEditCertificate={handleEditCertificate}
          certificatePage={certificatePage}
          certificateTotalPages={certificateTotalPages}
          certificatesTotal={certificatesTotal}
          onPageChange={handleCertificatePageChange}
        />
      )}

      {activeModule === "audit" && user.role === "admin" && <AuditModule auditLogs={auditLogs} />}
    </main>
  );
}
