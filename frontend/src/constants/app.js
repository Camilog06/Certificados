export const STUDENTS_PAGE_SIZE = 10;
export const CERTIFICATES_PAGE_SIZE = 10;

export const initialStudentForm = {
  full_name: "",
  identification: "",
  program: ""
};

export const initialLoginForm = {
  username: "",
  password: ""
};

export const initialCertificateForm = {
  student_id: "",
  certificate_type_id: "",
  purpose: ""
};

export const initialCertificateFilters = {
  search: "",
  student_name: "",
  certificate_type_id: "",
  date_from: "",
  date_to: ""
};
