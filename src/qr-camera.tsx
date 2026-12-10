import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Translate } from './i18n'
import { decodeRecipe } from './recipe-code'
import type { SharedRecipe } from './recipe-code'

/** Live camera scan of a recipe QR code. Frames are read on the device and never stored or sent. */
export function QrCamera({ onFound, onClose, t }: { onFound: (recipe: SharedRecipe) => void; onClose: () => void; t: Translate }) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let stream: MediaStream | undefined
    let frame = 0
    let stopped = false
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })

    async function start() {
      try {
        const { default: jsQR } = await import('jsqr')
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        if (stopped) return
        const element = video.current!
        element.srcObject = stream
        await element.play()
        const scan = () => {
          if (stopped || !context) return
          if (element.videoWidth) {
            const scale = Math.min(1, 720 / Math.max(element.videoWidth, element.videoHeight))
            canvas.width = Math.round(element.videoWidth * scale)
            canvas.height = Math.round(element.videoHeight * scale)
            context.drawImage(element, 0, 0, canvas.width, canvas.height)
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
            const found = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'dontInvert' })
            const recipe = found && decodeRecipe(new TextDecoder().decode(new Uint8Array(found.binaryData)))
            if (recipe) {
              navigator.vibrate?.(60)
              onFound(recipe)
              return
            }
          }
          frame = requestAnimationFrame(scan)
        }
        scan()
      } catch {
        setError(true)
      }
    }
    void start()
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [onFound])

  return (
    <div className="qr-camera">
      {error
        ? <p role="alert">{t('cameraFailed')}</p>
        : <><video ref={video} playsInline muted aria-label={t('scanCamera')} /><span className="qr-frame" aria-hidden="true" /></>}
      <p className="qr-hint">{t('scanCameraHint')}</p>
      <button type="button" className="round-button qr-close" aria-label={t('close')} onClick={onClose}><X size={22} /></button>
    </div>
  )
}
