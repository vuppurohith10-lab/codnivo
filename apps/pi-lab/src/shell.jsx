import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import LinuxLab from "./LinuxLab.jsx";
import { osLessons } from "../../../src/courses/os/os-course.js";

const examples = osLessons.map((l) => [l.title, l.exercise, l.code]);
const params = new URLSearchParams(location.search);
function Shell() {
  const [lesson, setLesson] = useState(
    () => osLessons[Number(params.get("lesson"))]?.id ?? 0,
  );
  useEffect(() => {
    function select(event) {
      const { type, id } = event.data ?? {};
      if (
        event.origin === location.origin &&
        event.source === window.parent &&
        type === "codnivo:os-lesson" &&
        Number.isInteger(id) &&
        osLessons[id]
      )
        setLesson(id);
    }
    window.addEventListener("message", select);
    return () => window.removeEventListener("message", select);
  }, []);
  return (
    <LinuxLab
      active
      levels={{}}
      parts={[]}
      pressed={{}}
      courseExamples={examples}
      lesson={lesson}
      memory={params.get("ram") === "128" ? 128 : 256}
    />
  );
}
createRoot(document.getElementById("root")).render(<Shell />);
