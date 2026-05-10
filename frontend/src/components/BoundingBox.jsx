export default function BoundingBox({ box, onDelete }) {
    return (
        <div
            className="absolute border-2 border-red-500 cursor-pointer hover:border-yellow-400 hover:bg-red-500 hover:bg-opacity-10"
            style={{
                left: box.x,
                top: box.y,
                width: box.width,
                height: box.height
            }}
            title={`Class: ${box.className}\nX:${Math.round(box.x)} Y:${Math.round(box.y)}\nW:${Math.round(box.width)} H:${Math.round(box.height)}`}
        >
            <button
                onClick={(e) => {
                    e.stopPropagation()
                    if (window.confirm(`Удалить аннотацию "${box.className}"?`)) {
                        onDelete(box.id)
                    }
                }}
                className="absolute -top-5 right-0 bg-red-500 text-white text-xs px-2 py-0.5 rounded hover:bg-red-700"
            >
                ✖
            </button>
            <div className="absolute -top-5 left-0 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded">
                {box.className}
            </div>
        </div>
    )
}