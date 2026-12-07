/**
 * Email HTML template functions
 *
 * These are pure functions that generate HTML strings.
 * No external dependencies, no side effects, no Resend imports.
 * All styling is inline CSS (email clients strip <style> tags).
 * All colors use hex values (email clients don't support CSS variables).
 */

/**
 * Escapes HTML special characters to prevent injection.
 * @param str - String to escape
 * @returns HTML-escaped string
 */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const COLORS = {
  sageGreen: "#7aaa6e",
  sageLight: "#eef4eb",
  bgCream: "#f8faf5",
  textDark: "#1a1a1a",
  textGray: "#666666",
  borderLight: "#e0e0e0",
  amberWarning: "#fff8e1",
  amberBorder: "#f59e0b",
};

const FONTS = {
  header: "Georgia, Cormorant Garamond, serif",
  body: "system-ui, -apple-system, sans-serif",
  mono: "Courier New, monospace",
};

interface BaseEmailData {
  spaName?: string;
  spaAddress?: string;
  spaPhone?: string;
  spaWebsite?: string;
}

/**
 * Wraps content in a consistent HTML email shell
 * - Sage/cream background
 * - White card with sage green top border
 * - Spa name header, footer with contact info
 */
function baseTemplate(
  content: string,
  title: string,
  options: {
    backgroundColor?: string;
    borderColor?: string;
    spaName?: string;
    spaAddress?: string;
    spaPhone?: string;
    spaWebsite?: string;
  } = {}
): string {
  const { backgroundColor = COLORS.bgCream, borderColor = COLORS.sageGreen } = options;
  const spaName = escapeHtml(options.spaName ?? "Serenity Spa");
  const spaAddress = escapeHtml(options.spaAddress ?? "");
  const spaPhone = escapeHtml(options.spaPhone ?? "");
  const spaWebsite = escapeHtml(options.spaWebsite ?? "");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:${backgroundColor};font-family:${FONTS.body};">
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
  <tr>
    <td align="center" style="padding:40px 20px;">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width:600px;background-color:#ffffff;border-top:4px solid ${borderColor};">
        <tr>
          <td style="padding:32px 24px 24px 24px;">
            <h1 style="font-family:${FONTS.header};color:${COLORS.textDark};font-size:24px;margin:0 0 16px 0;">${escapeHtml(title)}</h1>
            ${content}
          </td>
        </tr>
        <tr>
          <td style="padding:24px;border-top:1px solid ${COLORS.borderLight};">
            <p style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:12px;margin:0;">
              ${spaName}<br>
              ${spaAddress}<br>
              ${spaPhone}<br>
              ${spaWebsite}
            </p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

/**
 * Booking confirmation email
 */
export function bookingConfirmationEmail(data: {
  customerName: string;
  serviceName: string;
  therapistName: string;
  dateTime: string;
  durationMinutes: number;
  price: number;
  bookingReference: string;
} & BaseEmailData): string {
  const { customerName, serviceName, therapistName, dateTime, durationMinutes, price, bookingReference } = data;
  const content = `
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 16px 0;">Hello ${escapeHtml(customerName)},</p>
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 24px 0;">Your booking has been confirmed.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-bottom:24px;">
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Service</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(serviceName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Therapist</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(therapistName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Date &amp; time</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(dateTime)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Duration</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${durationMinutes} minutes</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Price</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">£${price.toFixed(2)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Reference</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(bookingReference)}</td></tr>
    </table>
    <p style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;margin:0;">We look forward to seeing you.</p>
  `;
  return baseTemplate(content, "Booking Confirmed", {
    spaName: data.spaName,
    spaAddress: data.spaAddress,
    spaPhone: data.spaPhone,
    spaWebsite: data.spaWebsite,
  });
}

/**
 * Booking reminder email
 */
export function bookingReminderEmail(data: {
  customerName: string;
  serviceName: string;
  therapistName: string;
  dateTime: string;
  durationMinutes: number;
  bookingReference: string;
} & BaseEmailData): string {
  const { customerName, serviceName, therapistName, dateTime, durationMinutes, bookingReference } = data;
  const content = `
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 16px 0;">Hello ${escapeHtml(customerName)},</p>
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 24px 0;">This is a reminder for your upcoming appointment.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-bottom:24px;">
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Service</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(serviceName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Therapist</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(therapistName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Date &amp; time</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(dateTime)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Duration</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${durationMinutes} minutes</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Reference</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(bookingReference)}</td></tr>
    </table>
    <p style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;margin:0;">Please arrive 10 minutes early.</p>
  `;
  return baseTemplate(content, "Appointment Reminder", {
    spaName: data.spaName,
    spaAddress: data.spaAddress,
    spaPhone: data.spaPhone,
    spaWebsite: data.spaWebsite,
  });
}

/**
 * Booking cancellation email
 */
export function bookingCancellationEmail(data: {
  customerName: string;
  serviceName: string;
  therapistName: string;
  dateTime: string;
  bookingReference: string;
} & BaseEmailData): string {
  const { customerName, serviceName, therapistName, dateTime, bookingReference } = data;
  const content = `
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 16px 0;">Hello ${escapeHtml(customerName)},</p>
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 24px 0;">Your booking has been cancelled.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-bottom:24px;">
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Service</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(serviceName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Therapist</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(therapistName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Date &amp; time</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(dateTime)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Reference</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(bookingReference)}</td></tr>
    </table>
    <p style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;margin:0;">You can book a new appointment anytime.</p>
  `;
  return baseTemplate(content, "Booking Cancelled", {
    spaName: data.spaName,
    spaAddress: data.spaAddress,
    spaPhone: data.spaPhone,
    spaWebsite: data.spaWebsite,
  });
}

/**
 * Alias for emailService compatibility: booking confirmation template
 */
export function bookingConfirmationTemplate(data: {
  to: string;
  customerName: string;
  referenceCode: string;
  serviceName: string;
  therapistName: string | null;
  appointmentDate: string;
  appointmentTime: string;
  notes: string | null;
  cancellationUrl: string;
} & BaseEmailData): string {
  return bookingConfirmationEmail({
    customerName: data.customerName,
    serviceName: data.serviceName,
    therapistName: data.therapistName ?? "",
    dateTime: `${data.appointmentDate} ${data.appointmentTime}`,
    durationMinutes: 60,
    price: 0,
    bookingReference: data.referenceCode,
    spaName: data.spaName,
    spaAddress: data.spaAddress,
    spaPhone: data.spaPhone,
    spaWebsite: data.spaWebsite,
  });
}

/**
 * Alias for emailService compatibility: admin new booking notification template
 */
export function adminNewBookingTemplate(data: {
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  serviceName: string;
  therapistName: string | null;
  appointmentDate: string;
  appointmentTime: string;
  notes: string | null;
} & BaseEmailData): string {
  const content = `
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 16px 0;">New booking received.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-bottom:24px;">
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Customer</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.customerName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Service</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.serviceName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Therapist</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.therapistName ?? "")}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Date &amp; time</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${data.appointmentDate} ${data.appointmentTime}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Reference</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.referenceCode)}</td></tr>
    </table>
  `;
  return baseTemplate(content, "New Booking", {
    spaName: data.spaName,
    spaAddress: data.spaAddress,
    spaPhone: data.spaPhone,
    spaWebsite: data.spaWebsite,
  });
}

/**
 * Alias for emailService compatibility: admin late cancellation alert template
 */
export function adminLateCancellationTemplate(data: {
  referenceCode: string;
  customerName: string;
  serviceName: string;
  therapistName: string | null;
  appointmentDate: string;
  appointmentTime: string;
  hoursUntilAppointment: number;
} & BaseEmailData): string {
  const content = `
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 16px 0;">Late cancellation alert.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-bottom:24px;">
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Customer</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.customerName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Service</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.serviceName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Therapist</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.therapistName ?? "")}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Date &amp; time</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${data.appointmentDate} ${data.appointmentTime}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Hours until</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${data.hoursUntilAppointment}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Reference</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.referenceCode)}</td></tr>
    </table>
  `;
  return baseTemplate(content, "Late Cancellation Alert", {
    spaName: data.spaName,
    spaAddress: data.spaAddress,
    spaPhone: data.spaPhone,
    spaWebsite: data.spaWebsite,
  });
}

/**
 * Alias for emailService compatibility: cancellation confirmation template
 */
export function cancellationConfirmationTemplate(data: {
  to: string;
  customerName: string;
  referenceCode: string;
  serviceName: string;
  therapistName: string | null;
  appointmentDate: string;
  appointmentTime: string;
} & BaseEmailData): string {
  const content = `
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 16px 0;">Hello ${escapeHtml(data.customerName)},</p>
    <p style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:16px;margin:0 0 24px 0;">Your booking has been cancelled.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-bottom:24px;">
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Service</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.serviceName)}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Therapist</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.therapistName ?? "")}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Date &amp; time</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${data.appointmentDate} ${data.appointmentTime}</td></tr>
      <tr><td style="font-family:${FONTS.body};color:${COLORS.textGray};font-size:14px;padding:8px 0;">Reference</td><td style="font-family:${FONTS.body};color:${COLORS.textDark};font-size:14px;padding:8px 0;text-align:right;">${escapeHtml(data.referenceCode)}</td></tr>
    </table>
  `;
  return baseTemplate(content, "Booking Cancelled", {
    spaName: data.spaName,
    spaAddress: data.spaAddress,
    spaPhone: data.spaPhone,
    spaWebsite: data.spaWebsite,
  });
}