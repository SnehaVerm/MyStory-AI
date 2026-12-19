// import "dotenv/config";
// import nodemailer from "nodemailer";

// export async function sendCode(email, code, minutes) {
//   const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS, EMAIL_PORT } = process.env;
//   if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS || !EMAIL_PORT) throw Error("Missing SMTP settings");
//   const transport = nodemailer.createTransport({
//     host: EMAIL_HOST, port: Number(EMAIL_PORT), secure: Number(EMAIL_PORT) === 465,
//     requireTLS: true, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
//     auth: { user: EMAIL_USER, pass: EMAIL_PASS.replace(/\s/g, "") }
//   });
//   await transport.sendMail({
//     from: { name: "MyStory AI", address: EMAIL_USER },
//     to: { address: email, name: "" },
//     subject: "Verify your email for MyStory AI",
//     text: "Your MyStory AI signup code is " + code + ". It expires in " + minutes +
//       " minutes. Enter it only on the signup screen where you requested it. Never share this code. If you didn't request it, ignore this email."
//   });
// }


import "dotenv/config";

export async function sendCode(email, code, minutes) {
  const { BREVO_API_KEY, BREVO_SENDER_EMAIL } = process.env;

  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
    throw new Error("Missing Brevo configuration");
  }

  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",

      headers: {
        "api-key": BREVO_API_KEY,
        "Content-Type": "application/json",
        accept: "application/json"
      },

      signal: AbortSignal.timeout(15000),

      body: JSON.stringify({
        sender: {
          name: "MyStory AI",
          email: BREVO_SENDER_EMAIL
        },

        to: [{ email }],

        subject: "Verify Your Email | MyStory AI",

        textContent: `
Your MyStory AI verification code is ${code}.
This code expires in ${minutes} minutes.
Never share your OTP with anyone.
If you did not request this code, ignore this email.
        `,

        htmlContent: `
          <div style="background:#0c071c;color:#ffffff;
            padding:30px;font-family:Arial,sans-serif;">

            <div style="max-width:500px;margin:auto;
              background:#1a1230;padding:30px;
              border-radius:20px;text-align:center;">

              <h1 style="color:#c084fc;">
                MyStory AI
              </h1>

              <h2>Verify Your Email</h2>

              <p>Your next adventure awaits!</p>

              <p>Use the verification code below
                to complete your signup.</p>

              <div style="background:#2d2045;
                color:#f9a8d4;font-size:36px;
                font-weight:bold;letter-spacing:10px;
                padding:20px;border-radius:12px;">
                ${code}
              </div>

              <p>This code expires in
                ${minutes} minutes.</p>

              <p style="color:#fca5a5;">
                Never share your OTP with anyone.
              </p>

              <p>If you did not request this code,
                please ignore this email.</p>

              <hr style="border:0;
                border-top:1px solid #45345e;">

              <p style="color:#c084fc;">
                Where Imagination Meets AI.
              </p>

              <p style="color:#9ca3af;font-size:12px;">
                © ${new Date().getFullYear()} MyStory AI
              </p>

            </div>
          </div>
        `
      })
    }
  );

  if (!response.ok) {
    const error = new Error(
      `Brevo email failed: HTTP ${response.status}`
    );

    error.code = `BREVO_${response.status}`;
    throw error;
  }

  const result = await response.json();

  console.log("Verification email accepted by Brevo");

  return result;
}
