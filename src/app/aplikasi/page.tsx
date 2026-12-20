import type { Metadata } from "next";
import Aplikasi from "./aplikasi";

export const metadata: Metadata = {
  title: "Kelola Uang",
};

export default function HalamanAplikasi() {
  return <Aplikasi />;
}
