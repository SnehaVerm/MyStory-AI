import {
  verifyEmailConnection,
  sendOTPEmail,
} from "./src/services/emailService.js";

try {
  await verifyEmailConnection();

  await sendOTPEmail(
    "receiver@gmail.com",
    "482916"
  );

  console.log("Test OTP email sent successfully");

} catch (error) {
  console.error("Email Error:", error.message);
}