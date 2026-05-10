import { Link } from "react-router-dom"

export default function ImageCard({ image, projectId, onDelete }) {
    return (
        <div className="bg-white rounded-xl shadow p-3">
            <img
                src={image.url}
                alt={image.name}
                className="w-full h-48 object-cover rounded"
            />

            <div className="mt-3 flex flex-col gap-2">
                <Link
                    to={`/annotate/${projectId}/${image.id}`}
                    className="bg-blue-500 text-white px-3 py-2 rounded text-center hover:bg-blue-600 transition"
                >
                    Добавить аннотацию
                </Link>

                <button
                    onClick={() => onDelete(image.id)}
                    className="bg-red-500 text-white px-3 py-2 rounded hover:bg-red-600 transition"
                >
                    Удалить
                </button>
            </div>
        </div>
    )
}