import { Link } from "react-router-dom"

export default function ProjectCard({ project, onDelete }) {
    return (
        <div className="bg-white rounded-xl shadow p-4">
            <h2 className="text-xl font-semibold text-forced-black">
                {project.title}
            </h2>

            <p className="text-gray-500 mb-4">
                Изображений: {project.images.length}
            </p>

            <div className="flex gap-2">
                <Link
                    to={`/project/${project.id}`}
                    className="bg-green-500 text-white px-3 py-2 rounded"
                >
                    Открыть
                </Link>

                <button
                    onClick={() => onDelete(project.id)}
                    className="bg-red-500 text-white px-3 py-2 rounded"
                >
                    Удалить
                </button>
            </div>
        </div>
    )
}