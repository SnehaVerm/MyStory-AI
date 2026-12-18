import "dotenv/config";
import nodemailer from "nodemailer";

export async function sendCode(email, code, minutes) {
  const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS, EMAIL_PORT } = process.env;
  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS || !EMAIL_PORT) throw Error("Missing SMTP settings");
  const transport = nodemailer.createTransport({
    host: EMAIL_HOST, port: Number(EMAIL_PORT), secure: Number(EMAIL_PORT) === 465,
    requireTLS: true, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
    auth: { user: EMAIL_USER, pass: EMAIL_PASS.replace(/\s/g, "") }
  });
  await transport.sendMail({
    from: { name: "MyStory AI", address: EMAIL_USER },
    to: { address: email, name: "" },
    subject: "Verify your email for MyStory AI",
    text: "Your MyStory AI signup code is " + code + ". It expires in " + minutes +
      " minutes. Enter it only on the signup screen where you requested it. Never share this code. If you didn't request it, ignore this email."
  });
}
