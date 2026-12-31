/* KTM Bikeville — bike reference data (prompt 1 of the reference) */

export type FinishId = "factory-orange" | "stealth-black" | "podium-white" | "factory-blue";
export type LightingId = "studio" | "sunset" | "night";

export interface BikeSpec {
  power: string;
  torque: string;
  weight: string;
  rows: { label: string; value: string }[];
}

export interface BikeContact {
  x: number; // 0..1 width share
  y: number; // 0..1 height share
}

export interface Bike {
  id: string;
  name: string;
  numeral: string;
  line: string;
  price: number; // rupees
  priceLabel: string; // pre-formatted with Indian digit grouping
  specs: BikeSpec;
  rearContact: BikeContact;
  frontContact: BikeContact;
  headlight: { x: number; y: number }; // 0..1 shares
  nativeFinish: FinishId;
  photo: string;
  fallbackPhoto: string;
  flipX?: boolean;
  photoWidth: number;
  photoHeight: number;
}

export const FINISHES: { id: FinishId; label: string; hex: string }[] = [
  { id: "factory-orange", label: "Factory orange", hex: "#ff6600" },
  { id: "stealth-black", label: "Stealth black", hex: "#1b1c20" },
  { id: "podium-white", label: "Podium white", hex: "#f7f5f2" },
  { id: "factory-blue", label: "Factory blue", hex: "#154684" },
];

export const LIGHTING: { id: LightingId; label: string }[] = [
  { id: "studio", label: "Studio" },
  { id: "sunset", label: "Sunset" },
  { id: "night", label: "Night" },
];

export const MENU_LINKS = [
  { id: "home", label: "Home", href: "#hero" },
  { id: "bikes", label: "Bikes", href: "#showroom" },
  { id: "riders", label: "Riders", href: "#riders" },
  { id: "types", label: "Types", href: "#types" },
  { id: "engineering", label: "Engineering", href: "#engineering" },
  { id: "blogs", label: "Blogs", href: "#reels" },
  { id: "trade", label: "Trade", href: "#trade" },
  { id: "contact", label: "Contact", href: "#footer" },
] as const;

export function formatINR(n: number): string {
  const s = String(Math.round(Math.abs(n)));
  if (s.length <= 3) return `₹${s}`;
  const head = s.slice(0, -3).replace(/(\d)(?=(\d{2})+(?!\d))/g, "$1,");
  return `₹${head},${s.slice(-3)}`;
}

export const BIKES: Bike[] = [
  {
    id: "ktm-1290-super-adventure-s",
    name: "1290 Super Adventure S",
    numeral: "1290",
    line: "Ready to ride. Ready to explore.",
    price: 2150000,
    priceLabel: "₹21,50,000",
    specs: {
      power: "160 HP",
      torque: "138 Nm",
      weight: "229 kg",
      rows: [
        { label: "Engine", value: "1301cc, V-Twin, LC8" },
        { label: "Power", value: "160 HP @ 9000 rpm" },
        { label: "Torque", value: "138 Nm @ 6500 rpm" },
        { label: "Weight", value: "229 kg (kerb)" },
        { label: "Fuel capacity", value: "23 L" },
        { label: "Seat height", value: "849 mm" },
      ],
    },
    rearContact: { x: 0.22, y: 0.88 },
    frontContact: { x: 0.78, y: 0.88 },
    headlight: { x: 0.73, y: 0.34 },
    nativeFinish: "factory-orange",
    photo: "/assets/bikes/1290-sas-official.png",
    fallbackPhoto: "/assets/bikes/1290-super-adventure-s.jpg",
    flipX: true,
    photoWidth: 1600,
    photoHeight: 900,
  },
  {
    id: "ktm-1390-super-duke-r",
    name: "1390 Super Duke R",
    numeral: "1390",
    line: "Ready to race. Ready to win.",
    price: 2400000,
    priceLabel: "₹24,00,000",
    specs: {
      power: "190 HP",
      torque: "145 Nm",
      weight: "197 kg",
      rows: [
        { label: "Engine", value: "1350cc, V-Twin, LC8" },
        { label: "Power", value: "190 HP @ 10000 rpm" },
        { label: "Torque", value: "145 Nm @ 8000 rpm" },
        { label: "Weight", value: "197 kg (kerb)" },
        { label: "Fuel capacity", value: "17.5 L" },
        { label: "Seat height", value: "834 mm" },
      ],
    },
    rearContact: { x: 0.22, y: 0.88 },
    frontContact: { x: 0.77, y: 0.88 },
    headlight: { x: 0.73, y: 0.36 },
    nativeFinish: "factory-orange",
    photo: "/assets/bikes/1390-sdr-official.png",
    fallbackPhoto: "/assets/bikes/1390-super-duke-r.jpg",
    photoWidth: 2000,
    photoHeight: 1333,
  },
  {
    id: "ktm-350-exc-f",
    name: "350 EXC-F",
    numeral: "350",
    line: "Ready to climb. Ready to conquer.",
    price: 1250000,
    priceLabel: "₹12,50,000",
    specs: {
      power: "43 HP",
      torque: "44 Nm",
      weight: "111 kg",
      rows: [
        { label: "Engine", value: "350cc, Single-cyl, SOHC" },
        { label: "Power", value: "43 HP @ 9000 rpm" },
        { label: "Torque", value: "44 Nm @ 7000 rpm" },
        { label: "Weight", value: "111 kg (dry)" },
        { label: "Fuel capacity", value: "9.5 L" },
        { label: "Seat height", value: "955 mm" },
      ],
    },
    rearContact: { x: 0.22, y: 0.89 },
    frontContact: { x: 0.78, y: 0.89 },
    headlight: { x: 0.72, y: 0.31 },
    nativeFinish: "podium-white",
    photo: "/assets/bikes/350-excf-official.png",
    fallbackPhoto: "/assets/bikes/350-exc-f.jpg",
    photoWidth: 2000,
    photoHeight: 1333,
  },
  {
    id: "ktm-390-enduro-r",
    name: "390 Enduro R",
    numeral: "390",
    line: "Ready to ride. Ready to dominate.",
    price: 450000,
    priceLabel: "₹4,50,000",
    specs: {
      power: "44 HP",
      torque: "39 Nm",
      weight: "128 kg",
      rows: [
        { label: "Engine", value: "399cc, Single-cyl, LC4c" },
        { label: "Power", value: "44 HP @ 8500 rpm" },
        { label: "Torque", value: "39 Nm @ 6500 rpm" },
        { label: "Weight", value: "128 kg (dry)" },
        { label: "Fuel capacity", value: "9 L" },
        { label: "Seat height", value: "890 mm" },
      ],
    },
    rearContact: { x: 0.22, y: 0.88 },
    frontContact: { x: 0.78, y: 0.88 },
    headlight: { x: 0.72, y: 0.34 },
    nativeFinish: "factory-orange",
    photo: "/assets/bikes/390-enduro-official.png",
    fallbackPhoto: "/assets/bikes/390-enduro-r.jpg",
    photoWidth: 1600,
    photoHeight: 900,
  },
  {
    id: "ktm-rc-390",
    name: "RC 390",
    numeral: "RC",
    line: "Ready to race. Ready to dominate.",
    price: 330000,
    priceLabel: "₹3,30,000",
    specs: {
      power: "43 HP",
      torque: "37 Nm",
      weight: "172 kg",
      rows: [
        { label: "Engine", value: "373cc, Single-cyl, DOHC" },
        { label: "Power", value: "43 HP @ 9000 rpm" },
        { label: "Torque", value: "37 Nm @ 7000 rpm" },
        { label: "Weight", value: "172 kg (kerb)" },
        { label: "Fuel capacity", value: "13.7 L" },
        { label: "Seat height", value: "824 mm" },
      ],
    },
    rearContact: { x: 0.21, y: 0.88 },
    frontContact: { x: 0.78, y: 0.88 },
    headlight: { x: 0.74, y: 0.38 },
    nativeFinish: "factory-blue",
    photo: "/assets/bikes/rc390-official.png",
    fallbackPhoto: "/assets/bikes/rc-390.jpg",
    photoWidth: 4000,
    photoHeight: 2667,
  },
];

export function bikeById(id: string): Bike | undefined {
  return BIKES.find((b) => b.id === id);
}
