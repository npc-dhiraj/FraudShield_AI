export const MESSAGE_CATEGORIES = [
  { id: "general", label: "General" },
  { id: "sms", label: "SMS" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "email", label: "Email" },
  { id: "job", label: "Job Offer" },
  { id: "bank", label: "Bank Alert" },
  { id: "payment", label: "Payment Request" }
];

export const EXAMPLE_SCENARIOS = [
  {
    id: "fake-kyc",
    label: "Fake Bank KYC",
    tag: "Scam Test",
    category: "bank",
    message:
      "URGENT: Dear Customer, your bank account KYC has expired today. Your account will be permanently blocked within 2 hours. Update PAN & OTP immediately at http://sbi-kyc-update-alert.xyz/verify to avoid suspension.",
    url: "http://sbi-kyc-update-alert.xyz/verify"
  },
  {
    id: "fake-courier",
    label: "Fake Courier Fee",
    tag: "Scam Test",
    category: "sms",
    message:
      "IndiaPost Alert: Your parcel #IN84920 could not be delivered due to an incomplete address. Pay a small redelivery fee of Rs. 25 within 12 hours or it will be returned: https://bit.ly/parcel-fee-pay",
    url: "https://bit.ly/parcel-fee-pay"
  },
  {
    id: "fake-job",
    label: "Fake Job Offer",
    tag: "Scam Test",
    category: "job",
    message:
      "Congratulations! You are shortlisted for a Work-From-Home Data Analyst role at GlobalTech (Salary: Rs. 55,000/month, no interview needed). To confirm your laptop dispatch and ID badge, pay a refundable Rs. 1,999 registration fee via UPI today.",
    url: ""
  },
  {
    id: "digital-arrest",
    label: "Digital Arrest Threat",
    tag: "Scam Test",
    category: "whatsapp",
    message:
      "CYBER CRIME & NARCOTICS NOTICE: A parcel with illegal items was seized in your name. You are under 'Digital Arrest' surveillance. Stay on WhatsApp video call, do not tell anyone, and transfer Rs. 85,000 to the RBI verification escrow account immediately to avoid arrest.",
    url: ""
  },
  {
    id: "genuine-bank",
    label: "Routine Bank Alert",
    tag: "Legit Test",
    category: "bank",
    message:
      "Alert: INR 1,250.00 debited from your savings account ending in 4821 on 05-Dec-2026 at City Metro Pharmacy. Available balance: INR 18,430.50. If you did not authorize this transaction, please call the official customer care number printed on the back of your debit card.",
    url: ""
  },
  {
    id: "normal-job",
    label: "Normal Job Email",
    tag: "Legit Test",
    category: "email",
    message:
      "Hello, thank you for applying for the Junior Support Engineer role at Northwind Systems. We would like to invite you for a 30-minute introductory video call next Tuesday at 11:00 AM. Please reply to this email with your preferred time slot. No fees or payments are ever required at any stage.",
    url: ""
  },
  {
    id: "suspicious-url",
    label: "Suspicious URL",
    tag: "URL Test",
    category: "general",
    message: "",
    url: "http://paypal.com.security-verify-account.top@198.51.100.42:8080/login?otp=true"
  },
  {
    id: "legit-url",
    label: "Legitimate URL",
    tag: "URL Test",
    category: "general",
    message: "",
    url: "https://www.wikipedia.org/wiki/Phishing"
  }
];
