export const businessConfig = {
  name: "Barbería El Club",
  tagline: "Reservá tu turno en 30 segundos, sin esperas.",
  address: "Av. Principal 1234, Colón",
  whatsapp: "5492473560723",
  adminPassword: "administrador123",
  currency: "$",
  requireDeposit: false,
  depositPercentage: 50,
  schedule: {
    openHour: 9,
    closeHour: 20,
    slotIntervalMinutes: 30,
    closedDays: [0], // 0 = Domingo
  },
  theme: {
    primaryColor: "#d97706", // Dorado/Ámbar con buen contraste sobre blanco (para estética/uñas podés usar "#e11d48")
    darkBg: "#09090b",
  }
};