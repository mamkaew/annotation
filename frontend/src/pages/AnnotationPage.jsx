import { useEffect, useRef, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { loadProjects, saveProjects } from "../utils/storage"
import BoundingBox from "../components/BoundingBox"
import { v4 as uuidv4 } from "uuid"

export default function AnnotationPage() {

    const { projectId, imageId } = useParams()
    const navigate = useNavigate()

    const [image, setImage] = useState(null)
    const [boxes, setBoxes] = useState([])

    const [drawing, setDrawing] = useState(false)
    const [start, setStart] = useState({ x: 0, y: 0 })
    const [currentBox, setCurrentBox] = useState(null)

    const containerRef = useRef()

    useEffect(() => {
        const projects = loadProjects()
        const project = projects.find(p => p.id === projectId)
        if (!project) return
        const img = project.images.find(i => i.id === imageId)
        if (!img) return
        setImage(img)
        setBoxes(img.annotations || [])
    }, [projectId, imageId])

    const getCoords = (e) => {
        const rect = containerRef.current.getBoundingClientRect()
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        }
    }

    const handleMouseDown = (e) => {
        if (e.target.tagName === 'BUTTON') return
        const coords = getCoords(e)
        setStart(coords)
        setDrawing(true)
        setCurrentBox(null)
    }

    const handleMouseMove = (e) => {
        if (!drawing) return
        const coords = getCoords(e)
        const width = Math.abs(coords.x - start.x)
        const height = Math.abs(coords.y - start.y)
        setCurrentBox({
            x: Math.min(start.x, coords.x),
            y: Math.min(start.y, coords.y),
            width: width,
            height: height
        })
    }

    const handleMouseUp = () => {
        if (!drawing) return
        setDrawing(false)

        if (!currentBox) {
            setCurrentBox(null)
            return
        }

        const MIN_SIZE = 10
        if (currentBox.width < MIN_SIZE || currentBox.height < MIN_SIZE) {
            console.log("Прямоугольник слишком маленький")
            setCurrentBox(null)
            return
        }

        const className = prompt("Введите класс объекта:", "object")
        if (!className || className.trim() === "") {
            setCurrentBox(null)
            return
        }

        const newBox = {
            id: uuidv4(),
            x: currentBox.x,
            y: currentBox.y,
            width: currentBox.width,
            height: currentBox.height,
            className: className.trim()
        }

        const updatedBoxes = [...boxes, newBox]
        setBoxes(updatedBoxes)

        const projects = loadProjects()
        const updatedProjects = projects.map(project => {
            if (project.id !== projectId) return project
            return {
                ...project,
                images: project.images.map(img => {
                    if (img.id !== imageId) return img
                    return { ...img, annotations: updatedBoxes }
                })
            }
        })
        saveProjects(updatedProjects)
        setCurrentBox(null)
    }

    const deleteBox = (boxId) => {
        const updated = boxes.filter(box => box.id !== boxId)
        setBoxes(updated)

        const projects = loadProjects()
        const updatedProjects = projects.map(project => {
            if (project.id !== projectId) return project
            return {
                ...project,
                images: project.images.map(img => {
                    if (img.id !== imageId) return img
                    return { ...img, annotations: updated }
                })
            }
        })
        saveProjects(updatedProjects)
    }

    if (!image) {
        return <div>Изображение не найдено</div>
    }

    return (
        <div className="p-6 bg-gray-100 min-h-screen">
            <div className="mb-4">
                <button
                    onClick={() => navigate(`/project/${projectId}`)}
                    className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
                >
                    ← Назад к проекту
                </button>
            </div>

            <h1 className="text-3xl font-bold mb-6">
                Аннотация: {image.name}
            </h1>

            <div className="flex gap-6">
                <div
                    ref={containerRef}
                    className="relative inline-block border bg-white shadow-lg"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    style={{ cursor: drawing ? 'crosshair' : 'crosshair' }}
                >
                    <img
                        src={image.url}
                        alt={image.name}
                        className="max-w-full h-auto"
                        draggable={false}
                    />

                    {boxes.map(box => (
                        <BoundingBox
                            key={box.id}
                            box={box}
                            onDelete={deleteBox}
                        />
                    ))}

                    {currentBox && currentBox.width > 5 && currentBox.height > 5 && (
                        <div
                            className="absolute border-2 border-blue-500 bg-blue-500 bg-opacity-10"
                            style={{
                                left: currentBox.x,
                                top: currentBox.y,
                                width: currentBox.width,
                                height: currentBox.height
                            }}
                        />
                    )}
                </div>

                <div className="w-80 bg-white rounded-lg shadow p-4">
                    <h3 className="font-bold text-lg mb-3">Аннотации</h3>

                    {boxes.length === 0 ? (
                        <p className="text-gray-500 text-sm">
                            Нет аннотаций. Нарисуйте прямоугольник на изображении.
                        </p>
                    ) : (
                        <div className="space-y-2 max-h-96 overflow-auto">
                            {boxes.map((box, idx) => (
                                <div key={box.id} className="bg-gray-50 rounded p-2 text-sm">
                                    <div className="font-semibold text-blue-600">
                                        {idx + 1}. {box.className}
                                    </div>
                                    <div className="text-gray-500 text-xs">
                                        x: {Math.round(box.x)}, y: {Math.round(box.y)}<br />
                                        w: {Math.round(box.width)}, h: {Math.round(box.height)}
                                    </div>
                                    <button
                                        onClick={() => deleteBox(box.id)}
                                        className="mt-1 text-red-500 text-xs hover:text-red-700"
                                    >
                                        Удалить
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="mt-4 pt-3 border-t text-xs text-gray-400">
                        Нажмите и тяните для создания прямоугольника
                    </div>
                </div>
            </div>
        </div>
    )
}