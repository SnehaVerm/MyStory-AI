import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 465),
  secure: true,

  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const verifyEmailConnection = async () => {
  await transporter.verify();
  console.log("Email service connected successfully");
};

export const sendOTPEmail = async (email, otp) => {
  const expiry = Number(process.env.OTP_EXPIRY_MINUTES || 5);

  return await transporter.sendMail({
    from: `"MyStory AI" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Verify Your Email - MyStory AI",

    text: `Your verification code is ${otp}. 
    It expires in ${expiry} minutes.
    Never share your OTP.`,

    html: `
      <div style="background:#0c071c;color:white;
      padding:30px;font-family:Arial,sans-serif;">

        <div style="max-width:500px;margin:auto;
        background:#1a1230;padding:30px;
        border-radius:20px;text-align:center;">

          <h1 style="color:#c084fc;">MyStory AI</h1>

          <h2>Verify Your Email</h2>

          <p>Your next adventure awaits!</p>

          <p>Enter this code to complete your signup.</p>

          <div style="background:#2d2045;
          color:#f9a8d4;font-size:36px;
          letter-spacing:10px;padding:20px;
          border-radius:12px;">
            ${otp}
          </div>

          <p>This code expires in ${expiry} minutes.</p>

          <p style="color:#fca5a5;">
            Never share your OTP with anyone.
          </p>

          <p>If you did not request this code,
          please ignore this email.</p>

          <hr>

          <p style="color:#c084fc;">
            Where Imagination Meets AI.
          </p>

        </div>
      </div>
    `,
  });
};