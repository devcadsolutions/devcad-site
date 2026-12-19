"use client";

import { useState } from "react";

const EMAIL = "devcadsolutions@gmail.com";
// FormSubmit relays the form to the inbox above. No account; the inbox owner confirms once by email.
const ENDPOINT = `https://formsubmit.co/ajax/${EMAIL}`;

type Status = "idle" | "sending" | "sent" | "fallback";

const fields = [
  { name: "software", label: "Software and versions", hint: "Revit 2024, AutoCAD, ACC, Excel…", rows: 1 },
  { name: "today", label: "What someone does by hand today", hint: "e.g. Re-placing light fixtures from the CAD plan after every revision…", rows: 3 },
  { name: "breaks", label: "Where it goes wrong", hint: "e.g. Levels get missed, and only one person knows the steps…", rows: 2 },
  { name: "output", label: "What a good result looks like", hint: "e.g. One click that places them all, ready to check…", rows: 2 },
] as const;

export default function BriefForm() {
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  const compose = (form: HTMLFormElement) => {
    const d = new FormData(form);
    const name = String(d.get("name") || "").trim();
    const company = String(d.get("company") || "").trim();
    const email = String(d.get("email") || "").trim();
    const lines = [
      `Name: ${name}`,
      email && `Email: ${email}`,
      company && `Company: ${company}`,
      "",
      ...fields.flatMap((f) => [`${f.label}:`, String(d.get(f.name) || "").trim() || "-", ""]),
      `Timing: ${String(d.get("timing") || "").trim() || "-"}`,
    ].filter((l): l is string => typeof l === "string");
    return {
      subject: `Workflow brief${company ? ` from ${company}` : name ? ` from ${name}` : ""}`,
      body: lines.join("\n"),
    };
  };

  const openMail = (form: HTMLFormElement) => {
    const { subject, body } = compose(form);
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    if (String(d.get("_honey") || "")) return; // bots fill the hidden field
    const { subject, body } = compose(form);
    setStatus("sending");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: subject,
          _template: "box",
          _captcha: "false",
          name: String(d.get("name") || ""),
          email: String(d.get("email") || ""),
          _replyto: String(d.get("email") || ""),
          brief: body,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && (json.success === true || json.success === "true")) {
        setStatus("sent");
        form.reset();
      } else {
        setStatus("fallback");
      }
    } catch {
      setStatus("fallback");
    }
  };

  const onCopy = async (form: HTMLFormElement | null) => {
    if (!form) return;
    const { subject, body } = compose(form);
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <form className="brief" onSubmit={onSubmit} id="brief">
      <div className="brief-row">
        <label>
          <span className="lettering">Your name</span>
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          <span className="lettering">Your email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
      </div>
      <label>
        <span className="lettering">Company (optional)</span>
        <input name="company" autoComplete="organization" />
      </label>
      <input type="text" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }} />
      {fields.map((f) => (
        <label key={f.name}>
          <span className="lettering">{f.label}</span>
          {f.rows > 1 ? (
            <textarea name={f.name} rows={f.rows} placeholder={f.hint} autoComplete="off" />
          ) : (
            <input name={f.name} placeholder={f.hint} autoComplete="off" />
          )}
        </label>
      ))}
      <label>
        <span className="lettering">Timing (optional)</span>
        <input name="timing" autoComplete="off" placeholder="e.g. Before the December issue, or whenever it’s ready…" />
      </label>
      <div className="hero-actions">
        <button type="submit" className="btn btn-ink" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : "Send the brief"}
        </button>
        <button
          type="button"
          className="btn btn-line"
          onClick={(e) => onCopy(e.currentTarget.closest("form"))}
        >
          {copied ? "Brief copied" : "Copy the brief"}
        </button>
      </div>
      <p className="small" style={{ color: "var(--graphite)", margin: 0 }} aria-live="polite">
        {status === "sent" && "Thanks, your brief is on its way. I’ll reply by email."}
        {status === "fallback" && (
          <>
            The form couldn&rsquo;t send just now.{" "}
            <button type="button" className="text-link" style={{ background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer" }} onClick={(e) => { const f = e.currentTarget.closest("form"); if (f) openMail(f); }}>
              Open it in your email app
            </button>{" "}
            or email {EMAIL}.
          </>
        )}
        {(status === "idle" || status === "sending") &&
          (copied
            ? `Paste it into an email to ${EMAIL}, LinkedIn or wherever suits you.`
            : `Sends straight to my inbox, delivered by FormSubmit. Prefer email? Write to ${EMAIL}.`)}
      </p>
    </form>
  );
}
