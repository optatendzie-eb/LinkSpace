"use client";
export default function ThemeToggle() {
  return (
    <button className="btn" aria-label="Changer de thème" onClick={() => {
      const d = document.documentElement.classList.toggle("dark");
      try { localStorage.setItem("th", d ? "dark" : "light"); } catch {}
    }}>◐</button>
  );
}
