package edu.ghrce.itinfinitum.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import edu.ghrce.itinfinitum.entity.*;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.List;

@Service
public class PdfGenerationService {

    private static final Color CRIMSON = new Color(220, 20, 60);
    private static final Color GOLD = new Color(212, 175, 55);
    private static final Color DARK_BG = new Color(18, 18, 24);
    private static final Color LIGHT_TEXT = new Color(235, 235, 242);
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    public byte[] generateQrPngBytes(String content, int size) {
        try {
            QRCodeWriter writer = new QRCodeWriter();
            BitMatrix matrix = writer.encode(content, BarcodeFormat.QR_CODE, size, size);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate QR code", e);
        }
    }

    public String generateQrBase64(String content) {
        return "data:image/png;base64," + Base64.getEncoder().encodeToString(generateQrPngBytes(content, 240));
    }

    public byte[] generateTeamConfirmationPdf(Team team, Registration reg, List<Participant> participants) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Event event = team.getEvent();
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, CRIMSON);
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, GOLD);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.DARK_GRAY);
            Font valueFont = FontFactory.getFont(FontFactory.HELVETICA, 10, Color.BLACK);

            Paragraph header = new Paragraph(event.getName() + " — OFFICIAL TEAM PASS", titleFont);
            doc.add(header);
            Paragraph sub = new Paragraph("G.H. Raisoni College of Engineering, Nagpur • Dept. of IT • BITS Forum × ACM Forum", subFont);
            sub.setSpacingAfter(14);
            doc.add(sub);

            PdfPTable summary = new PdfPTable(2);
            summary.setWidthPercentage(100);
            summary.setWidths(new float[]{68f, 32f});

            PdfPTable details = new PdfPTable(2);
            details.setWidthPercentage(100);
            addRow(details, "Team ID", team.getTeamCode(), labelFont, valueFont);
            addRow(details, "Team Name", team.getTeamName(), labelFont, valueFont);
            addRow(details, "Registration No.", reg.getRegistrationNumber(), labelFont, valueFont);
            addRow(details, "Registration Status", team.getRegistrationStatus(), labelFont, valueFont);
            addRow(details, "Track", team.getTrack() != null ? team.getTrack().getName() : "Open", labelFont, valueFont);
            addRow(details, "Problem Statement", team.getProblemStatement() != null
                    ? team.getProblemStatement().getCode() + " - " + team.getProblemStatement().getTitle()
                    : "Open Innovation", labelFont, valueFont);
            addRow(details, "Team Size", team.getTeamSize() + " Participant(s)", labelFont, valueFont);
            addRow(details, "Fee Amount", "INR " + (reg.getCalculatedAmountPaise() / 100), labelFont, valueFont);
            addRow(details, "Venue", event.getVenue() + ", " + event.getLocation(), labelFont, valueFont);

            PdfPCell leftCell = new PdfPCell(details);
            leftCell.setBorder(Rectangle.NO_BORDER);
            summary.addCell(leftCell);

            Image qrImage = Image.getInstance(generateQrPngBytes("ITINF:" + team.getTeamCode() + ":" + team.getQrToken(), 150));
            qrImage.scaleToFit(130, 130);
            PdfPCell qrCell = new PdfPCell();
            qrCell.setHorizontalAlignment(Element.ALIGN_CENTER);
            qrCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
            qrCell.addElement(qrImage);
            Paragraph qrLabel = new Paragraph("SCAN AT CHECK-IN\n" + team.getTeamCode(), labelFont);
            qrLabel.setAlignment(Element.ALIGN_CENTER);
            qrCell.addElement(qrLabel);
            summary.addCell(qrCell);

            doc.add(summary);

            Paragraph rosterTitle = new Paragraph("\nREGISTERED SQUAD ROSTER", subFont);
            rosterTitle.setSpacingBefore(12);
            rosterTitle.setSpacingAfter(6);
            doc.add(rosterTitle);

            PdfPTable roster = new PdfPTable(5);
            roster.setWidthPercentage(100);
            roster.setWidths(new float[]{22f, 24f, 16f, 24f, 14f});
            addHeaderCell(roster, "Participant Name");
            addHeaderCell(roster, "Email");
            addHeaderCell(roster, "Mobile");
            addHeaderCell(roster, "College & Dept");
            addHeaderCell(roster, "Year / Role");

            for (Participant p : participants) {
                roster.addCell(new Phrase(p.getFullName(), valueFont));
                roster.addCell(new Phrase(p.getEmail(), valueFont));
                roster.addCell(new Phrase(p.getMobile(), valueFont));
                roster.addCell(new Phrase(p.getCollege() + " (" + p.getDepartment() + ")", valueFont));
                roster.addCell(new Phrase(p.getYearOfStudy() + (Boolean.TRUE.equals(p.getIsLeader()) ? " • Leader" : ""), valueFont));
            }
            doc.add(roster);

            Paragraph footer = new Paragraph("\nNote: Carry a valid college photo ID card for physical QR verification at " + event.getVenue() + ".",
                    FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9, Color.GRAY));
            doc.add(footer);

            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate confirmation PDF", e);
        }
    }

    public byte[] generatePaymentReceiptPdf(Team team, Payment payment) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, CRIMSON);
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, GOLD);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.DARK_GRAY);
            Font valueFont = FontFactory.getFont(FontFactory.HELVETICA, 10, Color.BLACK);

            doc.add(new Paragraph(team.getEvent().getName() + " — PAYMENT RECEIPT", titleFont));
            Paragraph sub = new Paragraph("Official Transaction Acknowledgement • Razorpay Verified", subFont);
            sub.setSpacingAfter(16);
            doc.add(sub);

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            addRow(table, "Receipt Number", payment.getReceiptNumber(), labelFont, valueFont);
            addRow(table, "Team ID", team.getTeamCode(), labelFont, valueFont);
            addRow(table, "Team Name", team.getTeamName(), labelFont, valueFont);
            addRow(table, "Leader Email", team.getLeaderEmail(), labelFont, valueFont);
            addRow(table, "Razorpay Order ID", payment.getRazorpayOrderId(), labelFont, valueFont);
            addRow(table, "Razorpay Payment ID", payment.getRazorpayPaymentId() != null ? payment.getRazorpayPaymentId() : "N/A", labelFont, valueFont);
            addRow(table, "Amount Paid", payment.getCurrency() + " " + (payment.getAmountPaise() / 100) + ".00", labelFont, valueFont);
            addRow(table, "Payment Status", payment.getStatus(), labelFont, valueFont);
            addRow(table, "Verified Timestamp", payment.getVerifiedAt() != null ? payment.getVerifiedAt().format(FMT) : "Pending", labelFont, valueFont);
            doc.add(table);

            doc.add(new Paragraph("\nIssued electronically by IT INFINITUM Platform • G.H. Raisoni College of Engineering, Nagpur.",
                    FontFactory.getFont(FontFactory.HELVETICA, 9, Color.GRAY)));
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate payment receipt PDF", e);
        }
    }

    public byte[] generateCertificatePdf(Event event, Team team, Participant participant, Certificate cert) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4.rotate(), 48, 48, 42, 42);
            PdfWriter.getInstance(doc, out);
            doc.open();

            PdfPTable banner = new PdfPTable(1);
            banner.setWidthPercentage(100);
            PdfPCell cell = new PdfPCell();
            cell.setBackgroundColor(DARK_BG);
            cell.setPadding(28);
            cell.setBorderColor(GOLD);
            cell.setBorderWidth(3f);

            Font brand = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, GOLD);
            Font heading = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 28, CRIMSON);
            Font body = FontFactory.getFont(FontFactory.HELVETICA, 13, LIGHT_TEXT);
            Font nameFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 24, Color.WHITE);
            Font meta = FontFactory.getFont(FontFactory.HELVETICA, 10, GOLD);

            Paragraph p1 = new Paragraph("G.H. RAISONI COLLEGE OF ENGINEERING, NAGPUR • DEPT. OF INFORMATION TECHNOLOGY", brand);
            p1.setAlignment(Element.ALIGN_CENTER);
            cell.addElement(p1);

            Paragraph p2 = new Paragraph("\nCERTIFICATE OF " + cert.getCertificateType(), heading);
            p2.setAlignment(Element.ALIGN_CENTER);
            cell.addElement(p2);

            Paragraph p3 = new Paragraph("\nTHIS PROUDLY CERTIFIES THAT", body);
            p3.setAlignment(Element.ALIGN_CENTER);
            cell.addElement(p3);

            Paragraph pName = new Paragraph("\n" + participant.getFullName().toUpperCase(), nameFont);
            pName.setAlignment(Element.ALIGN_CENTER);
            cell.addElement(pName);

            Paragraph p4 = new Paragraph("\nof " + participant.getCollege() + " representing Team \"" + team.getTeamName()
                    + "\" (" + team.getTeamCode() + ") successfully participated in " + event.getName()
                    + " organized by BITS Forum × ACM Forum.", body);
            p4.setAlignment(Element.ALIGN_CENTER);
            p4.setSpacingBefore(12);
            cell.addElement(p4);

            Paragraph pCode = new Paragraph("\n\nCertificate Verification ID: " + cert.getCertificateCode()
                    + "   |   Issued: " + cert.getIssuedAt().format(FMT), meta);
            pCode.setAlignment(Element.ALIGN_CENTER);
            cell.addElement(pCode);

            banner.addCell(cell);
            doc.add(banner);
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate certificate PDF", e);
        }
    }

    private void addRow(PdfPTable table, String key, String val, Font keyFont, Font valFont) {
        PdfPCell c1 = new PdfPCell(new Phrase(key, keyFont));
        c1.setPadding(6);
        c1.setBackgroundColor(new Color(245, 245, 248));
        PdfPCell c2 = new PdfPCell(new Phrase(val != null ? val : "", valFont));
        c2.setPadding(6);
        table.addCell(c1);
        table.addCell(c2);
    }

    private void addHeaderCell(PdfPTable table, String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE)));
        cell.setBackgroundColor(DARK_BG);
        cell.setPadding(6);
        table.addCell(cell);
    }
}
