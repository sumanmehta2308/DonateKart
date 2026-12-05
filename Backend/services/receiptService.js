import PDFDocument from "pdfkit";

export const streamDonationReceiptPDF = (res, donation) => {
  const doc = new PDFDocument({ margin: 50, size: "A4" });

  const fileName = `Receipt-${donation.receipt_number || donation.id}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

  // Pipe PDF directly to HTTP response stream
  doc.pipe(res);

  doc
    .fontSize(22)
    .fillColor("#1a365d")
    .text("CHARITY DONATION PLATFORM", { align: "center" });

  doc
    .fontSize(12)
    .fillColor("#4a5568")
    .text("Official Donation Receipt", { align: "center" })
    .moveDown(1.5);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#cbd5e0").moveDown(1);

  const rawDate = donation.createdAt || donation.created_at || new Date();
  const formattedDate = new Date(rawDate).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  doc.fontSize(11).fillColor("#2d3748");
  doc.text(`Receipt Number: ${donation.receipt_number}`);
  doc.text(`Date: ${formattedDate}`);
  doc.text(`Payment ID: ${donation.razorpay_payment_id}`);
  doc.text(`Order ID: ${donation.razorpay_order_id}`);
  doc.moveDown(1);
  doc
    .fontSize(13)
    .fillColor("#1a365d")
    .text("Donor Details", { underline: true })
    .moveDown(0.4);
  doc.fontSize(11).fillColor("#2d3748");
  doc.text(
    `Name: ${
      donation.is_anonymous ? "Anonymous Donor" : donation.User?.name || "N/A"
    }`
  );
  if (!donation.is_anonymous && donation.User?.email) {
    doc.text(`Email: ${donation.User.email}`);
  }
  doc.moveDown(1);
  doc
    .fontSize(13)
    .fillColor("#1a365d")
    .text("Donation Details", { underline: true })
    .moveDown(0.4);
  doc.fontSize(11).fillColor("#2d3748");
  doc.text(
    `Charity Organization: ${donation.Charity?.organization_name || "N/A"}`
  );
  doc.text(
    `Registration No.: ${donation.Charity?.registration_number || "N/A"}`
  );
  doc.text(
    `Campaign / Project: ${
      donation.Project ? donation.Project.title : "Direct Charity Donation"
    }`
  );
  doc.text(`Amount Donated: INR ${Number(donation.amount).toFixed(2)}`);
  doc.text(`Payment Status: ${donation.payment_status}`);
  doc.moveDown(2);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#cbd5e0").moveDown(1);
  doc
    .fontSize(10)
    .fillColor("#718096")
    .text("Thank you for your generous contribution!", { align: "center" })
    .text(
      "This is a system-generated receipt and does not require a physical signature.",
      {
        align: "center",
      }
    );

  doc.end();
};
