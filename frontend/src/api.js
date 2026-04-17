const API_BASE = import.meta.env.VITE_API_PREFIX || "/api";

async function request(path, options = {}) {
  const token = localStorage.getItem("auth_token");
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...options
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "Error en la solicitud");
  }

  if (response.status === 204) return null;
  return response.json();
}

export function login(payload) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getStudents(params = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.skip !== undefined) query.set("skip", String(params.skip));
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  const qs = query.toString();
  return request(`/students${qs ? `?${qs}` : ""}`);
}

export async function downloadStudentsCsv() {
  const token = localStorage.getItem("auth_token");
  const response = await fetch(`${API_BASE}/students/export/csv`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "No se pudo descargar el CSV");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "estudiantes.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

export function createStudent(payload) {
  return request("/students", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateStudent(studentId, payload) {
  return request(`/students/${studentId}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

export function deleteStudent(studentId) {
  return request(`/students/${studentId}`, { method: "DELETE" });
}

export function getCertificateTypes() {
  return request("/certificate-types");
}

export function createCertificate(payload) {
  return request("/certificates", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateCertificate(certificateId, payload) {
  return request(`/certificates/${certificateId}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

export function getCertificates(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.student_name) params.set("student_name", filters.student_name);
  if (filters.certificate_type_id) params.set("certificate_type_id", String(filters.certificate_type_id));
  if (filters.date_from) params.set("date_from", filters.date_from);
  if (filters.date_to) params.set("date_to", filters.date_to);
  if (filters.skip !== undefined) params.set("skip", String(filters.skip));
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  const query = params.toString();
  return request(`/certificates${query ? `?${query}` : ""}`);
}

export function getAuditLogs(params = {}) {
  const query = new URLSearchParams();
  if (params.skip !== undefined) query.set("skip", String(params.skip));
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  const qs = query.toString();
  return request(`/audit-logs${qs ? `?${qs}` : ""}`);
}

export async function downloadCertificatePdf(certificateId) {
  const token = localStorage.getItem("auth_token");
  const response = await fetch(`${API_BASE}/certificates/${certificateId}/pdf`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "No se pudo descargar el PDF");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `certificado_${certificateId}.pdf`;
  anchor.click();
  URL.revokeObjectURL(url);
}
