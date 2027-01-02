import io
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.pdfgen import canvas


def make_english_report_png(out_path: Path, low_contrast: bool = False, rotate_deg: int = 0) -> None:
    bg = (210, 212, 210) if low_contrast else (255, 255, 255)
    fg = (145, 148, 145) if low_contrast else (20, 25, 20)
    img = Image.new("RGB", (900, 520), color=bg)
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default(size=22) if hasattr(ImageFont, "load_default") else ImageFont.load_default()

    lines = [
        "SOILSYNC SYNTHETIC LAB REPORT",
        "Parameter          Result     Unit",
        "Nitrogen (N)       245        kg/ha",
        "Phosphorus (P2O5)  18.5       kg/ha",
        "Potassium (K2O)    210        kg/ha",
        "Soil pH            6.8        pH",
        "Organic Carbon     0.62       %",
    ]
    y = 40
    for line in lines:
        draw.text((50, y), line, fill=fg, font=font)
        y += 58

    if rotate_deg:
        img = img.rotate(rotate_deg, expand=True, fillcolor=bg)
    img.save(out_path, format="PNG")


def make_digital_pdf(out_path: Path, multi_sample: bool = False, multi_page: bool = False) -> None:
    doc = SimpleDocTemplate(str(out_path), pagesize=A4)
    styles = getSampleStyleSheet()
    elements = [
        Paragraph("Synthetic Digital Soil Testing Laboratory Report", styles["Title"]),
        Spacer(1, 12),
    ]

    if multi_sample:
        data = [
            ["Parameter", "Sample A", "Sample B", "Unit"],
            ["Available Nitrogen", "245", "180", "kg/ha"],
            ["Phosphorus (P2O5)", "18.5", "14.2", "kg/ha"],
            ["Potassium (K2O)", "210", "195", "kg/ha"],
            ["Soil pH", "6.8", "7.1", "pH"],
        ]
    else:
        data = [
            ["Parameter", "Result", "Unit", "Status"],
            ["Available Nitrogen", "245", "kg/ha", "Low"],
            ["Phosphorus (P2O5)", "18.5", "kg/ha", "Medium"],
            ["Potassium (K2O)", "210", "kg/ha", "Medium"],
            ["Soil pH", "6.8", "pH", "Neutral"],
            ["Organic Carbon", "0.62", "%", "Medium"],
        ]

    table = Table(data)
    table.setStyle(
        TableStyle(
            [
                ("GRID", (0, 0), (-1, -1), 0.75, colors.black),
                ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey),
            ]
        )
    )
    elements.append(table)

    if multi_page:
        from reportlab.platypus import PageBreak

        elements.append(PageBreak())
        elements.append(Paragraph("Page 2: Micronutrients", styles["Heading2"]))
        t2 = Table([["Parameter", "Result", "Unit"], ["Zinc (Zn)", "0.75", "mg/kg"]])
        t2.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.75, colors.black)]))
        elements.append(t2)

    doc.build(elements)


def make_scanned_pdf(out_path: Path, png_path: Path) -> None:
    c = canvas.Canvas(str(out_path), pagesize=A4)
    w, h = A4
    c.drawImage(ImageReader(str(png_path)), 36, h - 380, width=w - 72, height=300)
    c.showPage()
    c.save()


def generate_all(fixtures_dir: Path) -> None:
    fixtures_dir.mkdir(parents=True, exist_ok=True)
    png_en = fixtures_dir / "04-english-soil-report.png"
    make_english_report_png(png_en)
    make_english_report_png(fixtures_dir / "07-rotated-soil-report.png", rotate_deg=5)
    make_english_report_png(fixtures_dir / "08-low-contrast-report.png", low_contrast=True)
    make_digital_pdf(fixtures_dir / "01-digital-soil-report.pdf")
    make_scanned_pdf(fixtures_dir / "02-scanned-soil-report.pdf", png_en)
    make_digital_pdf(fixtures_dir / "09-multiple-samples.pdf", multi_sample=True)
    make_digital_pdf(fixtures_dir / "10-multiple-pages.pdf", multi_page=True)
    (fixtures_dir / "14-corrupted-document.pdf").write_bytes(b"%PDF-1.4\n%%corrupted-body")
    (fixtures_dir / "15-unsupported-document.txt").write_text("Not a soil PDF", encoding="utf-8")


if __name__ == "__main__":
    generate_all(Path(__file__).resolve().parent)
