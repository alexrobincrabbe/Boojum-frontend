import { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';
import { X } from 'lucide-react';
import './ImageCropModal.css';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const CROP_BACKGROUND = '#000000';

interface ImageCropModalProps {
  imageSrc: string;
  onClose: () => void;
  /**
   * Receives the cropped image, or `null` for animated GIFs (a canvas would
   * flatten them to one frame) — upload the original file with `cropArea` instead.
   */
  onCropComplete: (croppedImageBlob: Blob | null, cropArea: Area) => void;
}

const ImageCropModal = ({ imageSrc, onClose, onCropComplete }: ImageCropModalProps) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const onCropChange = useCallback((crop: { x: number; y: number }) => {
    setCrop(crop);
  }, []);

  const onZoomChange = useCallback((zoom: number) => {
    setZoom(zoom);
  }, []);

  const onCropCompleteCallback = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const createImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.addEventListener('load', () => resolve(image));
      image.addEventListener('error', (error) => reject(error));
      image.src = url;
    });
  };

  const getCroppedImg = async (
    imageSrc: string,
    pixelCrop: Area
  ): Promise<Blob> => {
    const image = await createImage(imageSrc);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('No 2d context');
    }

    // Set canvas size to the cropped area
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;

    // When zoomed out the crop area extends past the image, so fill the gaps
    ctx.fillStyle = CROP_BACKGROUND;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, -pixelCrop.x, -pixelCrop.y);

    // Convert to blob
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Canvas is empty'));
            return;
          }
          resolve(blob);
        },
        'image/jpeg',
        0.95
      );
    });
  };

  const handleSave = async () => {
    if (!croppedAreaPixels) return;

    try {
      if (imageSrc.startsWith('data:image/gif')) {
        onCropComplete(null, croppedAreaPixels);
        onClose();
        return;
      }
      const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
      onCropComplete(croppedImage, croppedAreaPixels);
      onClose();
    } catch (error) {
      console.error('Error cropping image:', error);
    }
  };

  return (
    <div className="image-crop-overlay" onClick={onClose}>
      <div className="image-crop-modal" onClick={(e) => e.stopPropagation()}>
        <div className="image-crop-header">
          <h2 className="image-crop-title">Crop Profile Picture</h2>
          <button className="image-crop-close" onClick={onClose}>
            <X size={24} />
          </button>
        </div>
        <div className="image-crop-content">
          <div className="image-crop-container">
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              restrictPosition={zoom >= 1}
              aspect={1}
              onCropChange={onCropChange}
              onZoomChange={onZoomChange}
              onCropComplete={onCropCompleteCallback}
              cropShape="round"
              showGrid={false}
            />
          </div>
          <div className="image-crop-controls">
            <div className="zoom-control">
              <label>Zoom:</label>
              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="zoom-slider"
              />
              <span>{zoom.toFixed(1)}x</span>
            </div>
            <div className="crop-actions">
              <button className="crop-cancel-button" onClick={onClose}>
                Cancel
              </button>
              <button className="crop-save-button" onClick={handleSave}>
                Save
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageCropModal;

