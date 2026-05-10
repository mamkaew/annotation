import { useRef, useState } from "react"

export default function DropZone({ onUpload }) {
    const fileInputRef = useRef(null)
    const [selectedFiles, setSelectedFiles] = useState([])
    const [error, setError] = useState("")

    const isValidImage = (file) => {
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/bmp']
        return validTypes.includes(file.type)
    }

    const handleFiles = (files) => {
        const fileArray = Array.from(files)

        // Фильтруем только изображения
        const images = fileArray.filter(file => isValidImage(file))
        const invalidFiles = fileArray.filter(file => !isValidImage(file))

        if (invalidFiles.length > 0) {
            setError(`${invalidFiles.length} файл(ов) не являются изображениями и были пропущены`)
            setTimeout(() => setError(""), 3000)
        }

        if (images.length > 0) {
            setSelectedFiles(images.map(f => f.name))
            onUpload(images)
        } else if (images.length === 0 && fileArray.length > 0) {
            setError("Пожалуйста, загружайте только изображения")
            setTimeout(() => setError(""), 3000)
        }
    }

    const handleButtonClick = () => {
        fileInputRef.current.click()
    }

    const clearFiles = () => {
        setSelectedFiles([])
        fileInputRef.current.value = ''
    }

    return (
        <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.preventDefault()
                handleFiles(e.dataTransfer.files)
            }}
            className="border-2 border-dashed border-gray-400 rounded-xl p-6 text-center bg-white"
        >
            <input
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                ref={fileInputRef}
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
            />

            {error && (
                <div className="mb-4 p-2 bg-red-100 text-red-600 rounded-lg text-sm">
                    {error}
                </div>
            )}

            {selectedFiles.length > 0 ? (
                <div className="mb-4">
                    <p className="text-green-600 font-semibold">
                        Загружено изображений: {selectedFiles.length}
                    </p>
                    <div className="text-sm text-gray-500 mt-2 max-h-32 overflow-auto">
                        {selectedFiles.map((name, i) => (
                            <div key={i}>{name}</div>
                        ))}
                    </div>
                    <button
                        onClick={clearFiles}
                        className="mt-3 text-red-500 text-sm hover:text-red-700"
                    >
                        Очистить
                    </button>
                </div>
            ) : (
                <button
                    onClick={handleButtonClick}
                    className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition font-semibold"
                >
                    Выбрать изображения
                </button>
            )}

            <p className="mt-4 text-gray-500">
                Или перетащите изображения сюда
            </p>
            <p className="text-xs text-gray-400 mt-2">
                Поддерживаются: JPG, PNG, WEBP, GIF, BMP
            </p>
        </div>
    )
}