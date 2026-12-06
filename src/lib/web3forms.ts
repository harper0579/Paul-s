export const DEFAULT_WEB3FORMS_ACCESS_KEY = "f092d881-d9fe-4100-89cd-bf9879b1592f";

export interface QuoteWeb3FormsInput {
  referenceId: string;
  urgency: "standard" | "emergency";
  projectType: string;
  roofType: string;
  roofAge?: string;
  roofSize?: string;
  bestTimeToCall?: string;
  description?: string;
  name: string;
  phone: string;
  email?: string;
  town?: string;
  photosCount?: number;
}

export function getWeb3FormsAccessKey(envKey?: string): string {
  const trimmed = envKey?.trim();
  return trimmed || DEFAULT_WEB3FORMS_ACCESS_KEY;
}

export function buildQuoteWeb3FormsFields(
  input: QuoteWeb3FormsInput,
  accessKey: string
): Record<string, string> {
  const name = input.name.trim();
  const phone = input.phone.trim();
  const email = (input.email || "").trim();
  const town = (input.town || "").trim();
  const urgencyText =
    input.urgency === "emergency"
      ? "24/7 Emergency Leak — Urgent"
      : "Standard Quote / Inspection";
  const prefix =
    input.urgency === "emergency" ? "[URGENT 24/7 EMERGENCY]" : "[Quote Request]";
  const subject = `${prefix} ${input.projectType} (${input.roofType}) — ${name}${
    town ? ` in ${town}` : ""
  } [${input.referenceId}]`;

  const fields: Record<string, string> = {
    access_key: accessKey,
    subject,
    from_name: name,
    name,
    phone,
    town: town || "Not provided",
    urgency: urgencyText,
    project_type: input.projectType,
    roof_type: input.roofType,
    roof_age: input.roofAge || "Not provided",
    roof_size: input.roofSize || "Not provided",
    best_time_to_call: input.bestTimeToCall || "Anytime",
    reference_id: input.referenceId,
    message: [
      `Reference: ${input.referenceId}`,
      `Urgency: ${urgencyText}`,
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Email: ${email || "Not provided"}`,
      `Town: ${town || "Not provided"}`,
      `Project Type: ${input.projectType}`,
      `Roof Type: ${input.roofType}`,
      `Roof Age: ${input.roofAge || "Not provided"}`,
      `Approx. Roof Size: ${input.roofSize || "Not provided"}`,
      `Best Time to Call: ${input.bestTimeToCall || "Anytime"}`,
      `Photos Attached: ${
        input.photosCount && input.photosCount > 0
          ? `${input.photosCount} photo(s) (logged on website)`
          : "None"
      }`,
      "",
      "Job Details:",
      (input.description || "").trim() || "No additional details provided.",
    ].join("\n"),
  };

  if (email) {
    fields.email = email;
    fields.replyto = email;
  }

  return fields;
}

export function buildNewsletterWeb3FormsFields(
  email: string,
  source: string,
  accessKey: string,
  submittedAt = new Date().toISOString()
): Record<string, string> {
  const cleanEmail = email.trim();
  const cleanSource = source.trim() || "website";
  return {
    access_key: accessKey,
    subject: `[Seasonal Tips Signup] ${cleanEmail}`,
    from_name: "Paul's Roofing Website",
    name: cleanEmail,
    email: cleanEmail,
    source: cleanSource,
    message: [
      "New seasonal roofing tips subscriber:",
      `Email: ${cleanEmail}`,
      `Source: ${cleanSource}`,
      `Submitted: ${submittedAt}`,
    ].join("\n"),
  };
}

export function fieldsToFormData(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }
  return formData;
}

export async function submitToWeb3Forms(
  fields: Record<string, string>
): Promise<{ success: boolean; message?: string }> {
  // Use multipart/form-data without custom headers so the browser sends a
  // CORS simple request and avoids triggering an OPTIONS preflight.
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    body: fieldsToFormData(fields),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
  };
  return {
    success: Boolean(res.ok && data?.success),
    message: data?.message,
  };
}
