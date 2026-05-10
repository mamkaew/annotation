import { useEffect, useState } from "react"
import { v4 as uuidv4 } from "uuid"
import { loadProjects, saveProjects } from "../utils/storage"
import ProjectCard from "../components/ProjectCard"

export default function HomePage() {
    const [projects, setProjects] = useState([])
    const [title, setTitle] = useState("")

    useEffect(() => {
        setProjects(loadProjects())
    }, [])

    const createProject = () => {
        if (!title.trim()) return

        const newProject = {
            id: uuidv4(),
            title,
            images: []
        }

        const updated = [...projects, newProject]
        setProjects(updated)
        saveProjects(updated)
        setTitle("")
    }

    const deleteProject = (id) => {
        const updated = projects.filter(p => p.id !== id)
        setProjects(updated)
        saveProjects(updated)
    }

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <div className="flex justify-center items-center mb-6">
                <h1 className="text-3xl font-bold" style={{ color: '#000000' }}>
                    Проекты
                </h1>
                <div className="text-sm text-gray-500 absolute right-0">
                    Всего проектов: {projects.length}
                </div>
            </div>

            <div className="flex gap-2 mb-6">
                <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Название проекта"
                    className="border rounded px-4 py-2 w-full"
                    onKeyPress={(e) => e.key === 'Enter' && createProject()}
                />

                <button
                    onClick={createProject}
                    className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
                >
                    Создать
                </button>
            </div>

            {projects.length === 0 ? (
                <div className="text-center text-gray-500 py-10">
                    Нет проектов.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {projects.map(project => (
                        <ProjectCard
                            key={project.id}
                            project={project}
                            onDelete={deleteProject}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}