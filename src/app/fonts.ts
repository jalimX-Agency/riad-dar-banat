import { Hanken_Grotesk, Marcellus } from "next/font/google";

const marcellus = Marcellus({ weight: "400", subsets: ["latin"], variable: "--font-marcellus", display: "swap" });
const hanken = Hanken_Grotesk({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-hanken", display: "swap" });

export const fontClasses = `${marcellus.variable} ${hanken.variable}`;
