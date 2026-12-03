import { bookingGuestEmail, bookingHouseEmail, mailConfigured, sendMail } from "../src/lib/mail";

async function main() {
  const data = {
    reference: "TEST1234",
    roomName: "Suite Banat",
    guestName: "Test Visiteur",
    guestEmail: "test@example.com",
    guestPhone: "+212600000000",
    checkIn: "2026-12-20",
    checkOut: "2026-12-23",
    nights: 3,
    guests: 2,
    totalPrice: 4800,
    depositDue: 960,
    currency: "MAD",
    locale: "fr",
    notes: "Arrivée vers 21h.",
  };
  const guest = bookingGuestEmail(data);
  console.log("GUEST SUBJECT:", guest.subject);
  console.log(guest.text.split("\n").slice(4, 11).join("\n"));
  const house = bookingHouseEmail(data);
  console.log("HOUSE SUBJECT:", house.subject);
  console.log("mailConfigured:", mailConfigured());
  const sent = await sendMail("test@example.com", guest.subject, guest.text);
  console.log("sendMail (expect false, unconfigured):", sent);
}

main().then(() => process.exit(0));
