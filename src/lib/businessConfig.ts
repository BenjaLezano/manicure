export const businessConfig = {
  name: "Manicure Studio",
  tagline: "Semipermanente, kapping y soft gel. Reservá tu turno online en 30 segundos.",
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
    primaryColor: "#e11d48", // Rosa intenso ideal para manicura
    darkBg: "#09090b",
  }
};