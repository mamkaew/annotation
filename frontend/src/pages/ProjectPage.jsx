import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { v4 as uuidv4 } from "uuid"

import DropZone from "../components/DropZone"
import ImageCard from "../components/ImageCard"

import { loadProjects, saveProjects } from "../utils/storage"

export default function ProjectPage() {

    const { id } = useParams()
    const navigate = useNavigate()  // ДОБАВЬТЕ ЭТУ СТРОКУ

    const [project, setProject] = useState(null)

    useEffect(() => {
        const projects = loadProjects()
        const found = projects.find(p => p.id === id)
        setProject(found)
    }, [id])

    const uploadImages = (files) => {

        const readerPromises = files.map(file => {

            return new Promise(resolve => {

                const reader = new FileReader()

                reader.onload = () => {

                    resolve({
                        id: uuidv4(),
                        name: file.name,
                        url: reader.result,
                        annotations: []
                    })

                }

                reader.readAsDataURL(file)

            })

        })

        Promise.all(readerPromises).then(images => {

            const projects = loadProjects()

            const updated = projects.map(p => {

                if (p.id === id) {

                    return {
                        ...p,
                        images: [...p.images, ...images]
                    }

                }

                return p

            })

            saveProjects(updated)

            setProject(updated.find(p => p.id === id))

        })

    }

    const deleteImage = (imageId) => {

        const projects = loadProjects()

        const updated = projects.map(p => {

            if (p.id === id) {

                return {
                    ...p,
                    images: p.images.filter(img => img.id !== imageId)
                }

            }

            return p

        })

        saveProjects(updated)

        setProject(updated.find(p => p.id === id))

    }

    if (!project) return <div>Проект не найден</div>

    return (

        <div className="p-6 bg-gray-100 min-h-screen">

            <div className="mb-4">
                <button
                    onClick={() => navigate('/')}
                    className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition flex items-center gap-2"
                >
                    ← Назад к проектам
                </button>
            </div>

            <h1 className="text-3xl font-bold mb-6 text-forced-black">
                {project.title}
            </h1>

            <DropZone onUpload={uploadImages} />

            {project.images.length === 0 ? (
                <div className="text-center text-gray-500 mt-6 py-10 bg-white rounded-xl">
                    Нет изображений.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
                    {project.images.map(image => (
                        <ImageCard
                            key={image.id}
                            image={image}
                            projectId={project.id}
                            onDelete={deleteImage}
                        />
                    ))}
                </div>
            )}

        </div>

    )

}