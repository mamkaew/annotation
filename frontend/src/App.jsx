import { Routes, Route } from "react-router-dom"
import HomePage from "./pages/HomePage"
import ProjectPage from "./pages/ProjectPage"
import AnnotationPage from "./pages/AnnotationPage.jsx"

export default function App() {
    return (
        <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/project/:id" element={<ProjectPage />} />
            <Route path="/annotate/:projectId/:imageId" element={<AnnotationPage />} />
        </Routes>
    )
}