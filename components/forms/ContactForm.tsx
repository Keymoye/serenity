"use client";

import { useState } from "react";
import {
  contactFormSchema,
  type ContactFormInput,
} from "@/lib/utils/validation";
import { postJson, useApi } from "@/lib/utils/api";
import { Spinner } from "@/components/ui/Spinner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextArea } from "@/components/ui/TextArea";

export function ContactForm() {
  const [values, setValues] = useState<ContactFormInput>({
    fullName: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (field: keyof ContactFormInput) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [field]: event.target.value }));
      if (fieldErrors[field]) {
        setFieldErrors((prev) => ({ ...prev, [field]: "" }));
      }
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setMessage("");
    try {
      contactFormSchema.parse(values);
      await postJson("/api/contact", values);
      setMessage("Thank you for your message!");
      setValues({ fullName: "", email: "", subject: "", message: "" });
    } catch (err) {
      if (err instanceof Error && err.message.includes("validation")) {
        setFieldErrors({ general: err.message });
      } else {
        setMessage("Failed to send message. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">Contact us</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          id="fullName"
          label="Full name"
          type="text"
          autoComplete="name"
          value={values.fullName}
          onChange={handleChange("fullName")}
          required
          error={fieldErrors.fullName}
        />
        <Input
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange("email")}
          required
          error={fieldErrors.email}
        />
      </div>
      <Input
        id="subject"
        label="Subject"
        type="text"
        value={values.subject}
        onChange={handleChange("subject")}
        required
        error={fieldErrors.subject}
      />
      <TextArea
        id="message"
        label="Message"
        rows={4}
        value={values.message}
        onChange={handleChange("message")}
        required
        error={fieldErrors.message}
      />
      <Button type="submit" loading={submitting} className="w-full">
        {submitting ? (
          <>
            <Spinner size={4} /> Sending...
          </>
        ) : (
          "Send message"
        )}
      </Button>
      {message && <p className="text-sm text-slate-600">{message}</p>}
    </form>
  );
}
