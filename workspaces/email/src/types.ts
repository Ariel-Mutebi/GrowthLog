/** A rendered email, ready to hand to nodemailer. */
export interface Email {
  subject: string;
  html: string;
  text: string;
}

/** The words and link that make up a single-action email. */
export interface ActionEmailContent {
  subject: string;
  preview: string;
  heading: string;
  body: string;
  buttonLabel: string;
  url: string;
  expiry: string;
  footer: string;
}

/** A code-entry email, with a link that does the same job. */
export interface CodeEmailContent extends ActionEmailContent {
  code: string;
}
