"use client";

import { useState } from "react";
import { siteConfig } from "@/data/siteConfig";
import { ArrowUpRight, Copy } from "lucide-react";

export function ContactForm() {
  const [feedback, setFeedback] = useState("");
  function draft(form: HTMLFormElement) {
    const data = new FormData(form);
    return {
      subject: String(data.get("subject") || "Portfolio enquiry"),
      body: `${data.get("message")}\n\n${data.get("name")}\n${data.get("email")}`,
    };
  }
  return (
    <form
      onChange={() => setFeedback("")}
      onSubmit={(e) => {
        e.preventDefault();
        const { subject, body } = draft(e.currentTarget);
        window.location.href = `mailto:${siteConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        setFeedback(
          "Send the draft from your email app. If it didn’t open, copy the message instead.",
        );
      }}
    >
      <h2>Write a message</h2>
      <p className="muted">Review and send the draft in your email app.</p>
      <div className="fields">
        <label>
          Your name
          <input autoComplete="name" name="name" required maxLength={120} />
        </label>
        <label>
          Your email
          <input
            type="email"
            autoComplete="email"
            name="email"
            required
            maxLength={254}
          />
        </label>
        <label>
          Subject
          <input name="subject" required maxLength={160} />
        </label>
        <label>
          Message
          <textarea name="message" rows={5} required />
        </label>
      </div>
      <div className="actions">
        <button className="button">
          Open email app <ArrowUpRight size={18} />
        </button>
        <button
          type="button"
          className="inline-link"
          onClick={async (e) => {
            const form = e.currentTarget.form;
            if (!form || !form.reportValidity()) return;
            const { subject, body } = draft(form);
            try {
              await navigator.clipboard.writeText(
                `To: ${siteConfig.email}\nSubject: ${subject}\n\n${body}`,
              );
              setFeedback("Copied. Paste the message into your email app.");
            } catch {
              setFeedback(
                "Clipboard unavailable. Select your message and copy it manually.",
              );
            }
          }}
        >
          <Copy size={16} /> Copy message
        </button>
      </div>
      <p role="status">{feedback}</p>
    </form>
  );
}
