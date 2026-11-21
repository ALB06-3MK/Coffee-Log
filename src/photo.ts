import { bagPhoto } from './config'

export async function readBagPhoto(file: File) {
  if (file.size > bagPhoto.maxFileBytes || !bagPhoto.mimeTypes.some((type) => type === file.type)) {
    throw new Error('Unsupported photo')
  }

  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, bagPhoto.maxEdgePx / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Photo conversion unavailable')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', bagPhoto.jpegQuality)
  } finally {
    URL.revokeObjectURL(url)
  }
}
