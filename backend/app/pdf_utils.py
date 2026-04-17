from io import BytesIO
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.pdfgen import canvas


def _format_issue_date(raw_value) -> str:
    if isinstance(raw_value, datetime):
        return raw_value.strftime("%d/%m/%Y")

    if isinstance(raw_value, str):
        normalized = raw_value.replace("Z", "")
        try:
            dt = datetime.fromisoformat(normalized)
            return dt.strftime("%d/%m/%Y")
        except ValueError:
            return raw_value.split(" ")[0]

    return ""


def build_certificate_pdf(certificate: dict) -> bytes:
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    student_name = certificate.get("student_name", "N/A")
    student_identification = certificate.get("student_identification", "N/A")
    program = certificate.get("program", "N/A")
    certificate_type_name = certificate.get("certificate_type_name", "N/A")
    purpose = certificate.get("purpose") or "Proceso academico"
    certificate_id = certificate.get("id", "N/A")
    issued_date = _format_issue_date(certificate.get("created_at"))

    pdf.setTitle(f"certificado_{certificate_id}")

    outer_margin = 1.2 * cm
    inner_margin = 1.8 * cm

    pdf.setStrokeColor(colors.HexColor("#A79063"))
    pdf.setLineWidth(2.2)
    pdf.roundRect(outer_margin, outer_margin, width - (2 * outer_margin), height - (2 * outer_margin), 10, stroke=1, fill=0)

    pdf.setStrokeColor(colors.HexColor("#D0BE96"))
    pdf.setLineWidth(1)
    pdf.roundRect(inner_margin, inner_margin, width - (2 * inner_margin), height - (2 * inner_margin), 8, stroke=1, fill=0)

    header_y = height - 4.2 * cm
    pdf.setFillColor(colors.HexColor("#F2ECDE"))
    pdf.roundRect(inner_margin + 0.4 * cm, header_y, width - (2 * (inner_margin + 0.4 * cm)), 2.7 * cm, 8, stroke=0, fill=1)

    pdf.setFillColor(colors.HexColor("#57452A"))
    pdf.setFont("Helvetica-Bold", 13)
    pdf.drawCentredString(width / 2, height - 2.35 * cm, "INSTITUCION EDUCATIVA XYZ")

    pdf.setFillColor(colors.HexColor("#111111"))
    pdf.setFont("Helvetica-Bold", 24)
    pdf.drawCentredString(width / 2, height - 5.4 * cm, "CERTIFICADO ACADEMICO")

    pdf.setFont("Helvetica", 12)
    pdf.drawCentredString(width / 2, height - 6.4 * cm, "La coordinacion academica certifica que")

    pdf.setFont("Helvetica-Bold", 20)
    pdf.setFillColor(colors.HexColor("#1D1D1D"))
    pdf.drawCentredString(width / 2, height - 7.9 * cm, student_name.upper())

    pdf.setFillColor(colors.HexColor("#111111"))
    pdf.setFont("Helvetica", 12)
    pdf.drawCentredString(
        width / 2,
        height - 9.0 * cm,
        f"identificado con documento No. {student_identification}, pertenece al programa {program}.",
    )
    pdf.drawCentredString(
        width / 2,
        height - 9.8 * cm,
        f"Se expide el presente certificado de tipo '{certificate_type_name}' con motivo: {purpose}.",
    )

    info_x = inner_margin + 0.8 * cm
    info_y = height - 14.2 * cm
    info_w = width - (2 * (inner_margin + 0.8 * cm))
    info_h = 3.5 * cm

    pdf.setFillColor(colors.HexColor("#F8F5EE"))
    pdf.setStrokeColor(colors.HexColor("#D7C6A2"))
    pdf.roundRect(info_x, info_y, info_w, info_h, 6, stroke=1, fill=1)

    pdf.setFillColor(colors.HexColor("#333333"))
    pdf.setFont("Helvetica", 11)
    pdf.drawString(info_x + 0.5 * cm, info_y + 1.7 * cm, f"Fecha de emision: {issued_date}")
    pdf.drawString(info_x + 0.5 * cm, info_y + 0.85 * cm, "Documento generado digitalmente por el Sistema de Certificados")

    sign_y = 4.2 * cm
    left_line_x1 = inner_margin + 1.1 * cm
    left_line_x2 = width / 2 - 1.1 * cm
    right_line_x1 = width / 2 + 1.1 * cm
    right_line_x2 = width - inner_margin - 1.1 * cm

    pdf.setStrokeColor(colors.HexColor("#7E7E7E"))
    pdf.line(left_line_x1, sign_y, left_line_x2, sign_y)
    pdf.line(right_line_x1, sign_y, right_line_x2, sign_y)

    pdf.setFillColor(colors.HexColor("#3F3F3F"))
    pdf.setFont("Helvetica", 10)
    pdf.drawCentredString((left_line_x1 + left_line_x2) / 2, sign_y - 0.55 * cm, "Coordinacion Academica")
    pdf.drawCentredString((right_line_x1 + right_line_x2) / 2, sign_y - 0.55 * cm, "Secretaria General")

    pdf.showPage()
    pdf.save()

    buffer.seek(0)
    return buffer.read()
