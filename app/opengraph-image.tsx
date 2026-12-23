import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Two tin cans joined by a string, one in daylight and one at night";
const tin = (c: string) => (
  <svg width="230" height="290" viewBox="0 0 120 150">
    <path d="M12 22v104c0 10 21 18 48 18s48-8 48-18V22z" fill="#C9D6DC" /><path d="M12 40v72c0 10 21 18 48 18s48-8 48-18V40c0 10-21 18-48 18s-48-8-48-18z" fill={c} />
    <ellipse cx="60" cy="22" rx="48" ry="17" fill="#EDF3F5" /><ellipse cx="60" cy="22" rx="38" ry="12" fill="#8FA3B0" />
    <circle cx="42" cy="86" r="7" fill="#302B3D" /><circle cx="78" cy="86" r="7" fill="#302B3D" /><path d="M46 103q14 12 28 0" fill="none" stroke="#302B3D" strokeWidth="5" strokeLinecap="round" />
  </svg>
);
export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative" }}>
      <div style={{ width: 600, height: 630, background: "#B9D8FF" }} /><div style={{ width: 600, height: 630, background: "#5B4F8C" }} />
      <svg style={{ position: "absolute", left: 0, top: 0 }} width="1200" height="630" viewBox="0 0 1200 630"><path d="M300 330C450 520 750 520 900 330" fill="none" stroke="#E0628F" strokeWidth="9" strokeLinecap="round" /></svg>
      <div style={{ position: "absolute", left: 90, top: 170, display: "flex" }}>{tin("#FFD36E")}</div>
      <div style={{ position: "absolute", right: 90, top: 170, display: "flex" }}>{tin("#F49BBE")}</div>
    </div>, size);
}
