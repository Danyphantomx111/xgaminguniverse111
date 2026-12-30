const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_INPUT_BYTES = 5 * 1024 * 1024

export function optimizeImage(file, { maxSize = 1200, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No se seleccionó ningún archivo.'))
      return
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      reject(new Error('Formato no permitido. Usa JPG, PNG o WebP.'))
      return
    }
    if (file.size > MAX_INPUT_BYTES) {
      reject(new Error('La imagen supera 5 MB. Elige un archivo más ligero.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('El archivo no parece una imagen válida.'))
      image.onload = () => {
        try {
          const scale = Math.min(1, maxSize / Math.max(image.width, image.height))
          const width = Math.max(1, Math.round(image.width * scale))
          const height = Math.max(1, Math.round(image.height * scale))
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const context = canvas.getContext('2d')
          context.drawImage(image, 0, 0, width, height)
          const dataUrl = canvas.toDataURL('image/webp', quality)
          resolve(dataUrl.startsWith('data:image/') ? dataUrl : canvas.toDataURL('image/jpeg', quality))
        } catch {
          reject(new Error('No se pudo procesar la imagen en este navegador.'))
        }
      }
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
