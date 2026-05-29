import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { Layout } from "@/components/Layout";
import { EditCardPage } from "@/pages/EditCardPage";
import { HomePage } from "@/pages/HomePage";
import { NewCardPage } from "@/pages/NewCardPage";
import { StudyPage } from "@/pages/StudyPage";

function useDarkMode() {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const stored = localStorage.getItem("theme");
    if (stored === "dark") return true;
    if (stored === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  return { dark, toggle: () => setDark((d) => !d) };
}

export default function App() {
  const { dark, toggle } = useDarkMode();

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout dark={dark} onToggleDark={toggle} />}>
          <Route index element={<HomePage />} />
          <Route path="new" element={<NewCardPage />} />
          <Route path="edit/:id" element={<EditCardPage />} />
          <Route path="study" element={<StudyPage />} />
          <Route path="study/:id" element={<StudyPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
