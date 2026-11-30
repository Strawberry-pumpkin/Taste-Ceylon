// Rasa contact details, shared by the footer, About and the policies.
// TODO(product): sample contact details from the design. Replace with real ones before launch,
// then remove the "Sample contact details" note in the footer.

export const CONTACT = {
  email: "hello@rasa.example",
  privacyEmail: "privacy@rasa.example",
  phone: { display: "+94 11 555 0142", tel: "+94115550142" },
  whatsapp: { display: "+94 77 555 0142", wa: "94775550142" },
  address: "Colombo 03, Sri Lanka",
  hours: "Mon to Sat, 9 am to 6 pm (Sri Lanka time)",
} as const;
