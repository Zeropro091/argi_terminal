import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  X,
  CheckCircle,
  AlertTriangle,
  Info,
  Sparkles,
  Leaf,
  AlertCircle,
  ChevronRight,
  Download,
  RefreshCw
} from 'lucide-react';
import {
  cropDiseaseService,
  DetectionResult,
  CROP_TYPES,
  getSeverityColor,
  getSeverityLabel,
  loadImageFromFile,
  getDiseaseById,
  DiseaseInfo
} from '../lib/diseaseDetection';

// Import improved service for better accuracy
import {
  improvedCropDiseaseService as improvedService
} from '../lib/diseaseDetectionImproved';

interface DiseaseDetectionProps {
  onDetectionComplete?: (result: any) => void;
}

export default function DiseaseDetection({ onDetectionComplete }: DiseaseDetectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState('rice');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    // Preload TensorFlow.js model from improved service
    improvedService.loadModel?.();
  }, []);

  useEffect(() => {
    return () => {
      // Cleanup camera stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Harap pilih file gambar yang valid');
      return;
    }

    setError(null);
    setIsAnalyzing(true);
    setResult(null);

    try {
      // Display image preview
      const reader = new FileReader();
      reader.onload = async (e) => {
        const imageUrl = e.target?.result as string;
        setUploadedImage(imageUrl);

        // Load image for analysis
        const img = await loadImageFromFile(file);
        await analyzeImage(img);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setError(err.message || 'Gagal memproses gambar');
      setIsAnalyzing(false);
    }
  };

  const analyzeImage = async (img: HTMLImageElement) => {
    try {
      // Use improved service for better accuracy and "I don't know" responses
      const detectionResult = await improvedService.detectDisease(img, selectedCrop, 'id');
      setResult(detectionResult);
      onDetectionComplete?.(detectionResult);
    } catch (err: any) {
      setError(err.message || 'Gagal mendeteksi penyakit');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err: any) {
      setError('Tidak dapat mengakses kamera: ' + err.message);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const imageUrl = canvas.toDataURL('image/jpeg');
    setUploadedImage(imageUrl);
    stopCamera();

    // Create image element for analysis
    const img = new Image();
    img.onload = async () => {
      setIsAnalyzing(true);
      await analyzeImage(img);
    };
    img.src = imageUrl;
  };

  const resetDetection = () => {
    setUploadedImage(null);
    setResult(null);
    setError(null);
    setShowDetails(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Floating button when closed
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-6 bg-[var(--color-terminal-amber)] text-black p-4 rounded-full shadow-lg hover:scale-110 transition-transform z-40"
        title="Deteksi Penyakit Tanaman"
      >
        <Camera className="w-6 h-6" />
      </button>
    );
  }

  const disease = result?.disease;
  const isHealthy = result?.imageAnalysis?.healthy ?? false;

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-black border-2 border-[var(--color-terminal-green)] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[var(--color-terminal-green)] text-black p-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Leaf className="w-6 h-6" />
            <div>
              <h2 className="font-bold text-lg">DETEKSI PENYAKIT TANAMAN</h2>
              <p className="text-xs opacity-80">AI-powered Crop Disease Detection</p>
            </div>
          </div>
          <button
            onClick={() => {
              setIsOpen(false);
              stopCamera();
            }}
            className="p-2 hover:bg-black/20 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Crop Selection */}
          <div className="flex flex-wrap gap-2">
            <label className="text-[var(--color-terminal-dim)] text-sm mr-2 self-center">JENIS TANAMAN:</label>
            {CROP_TYPES.map(crop => (
              <button
                key={crop.value}
                onClick={() => {
                  setSelectedCrop(crop.value);
                  setResult(null);
                }}
                className={`px-3 py-1 text-sm font-bold border transition-colors ${
                  selectedCrop === crop.value
                    ? 'bg-[var(--color-terminal-green)] text-black border-[var(--color-terminal-green)]'
                    : 'border-[var(--color-terminal-border)] text-[var(--color-terminal-dim)] hover:text-[var(--color-terminal-green)] hover:border-[var(--color-terminal-green)]'
                }`}
              >
                {crop.label}
              </button>
            ))}
          </div>

          {/* Image Upload / Camera */}
          {!uploadedImage ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* File Upload */}
              <div className="border-2 border-dashed border-[var(--color-terminal-border)] rounded-lg p-8 text-center hover:border-[var(--color-terminal-green)] transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="disease-image-upload"
                />
                <label htmlFor="disease-image-upload" className="cursor-pointer">
                  <Upload className="w-12 h-12 mx-auto mb-4 text-[var(--color-terminal-green)]" />
                  <p className="text-[var(--color-terminal-green)] font-bold mb-2">UPLOAD GAMBAR</p>
                  <p className="text-xs text-[var(--color-terminal-dim)]">
                    Klik atau seret file gambar ke sini
                  </p>
                  <p className="text-[10px] text-[var(--color-terminal-dim)] mt-2">
                    Format: JPG, PNG, WebP (Max 10MB)
                  </p>
                </label>
              </div>

              {/* Camera */}
              <div className="border-2 border-dashed border-[var(--color-terminal-border)] rounded-lg p-8 text-center hover:border-[var(--color-terminal-green)] transition-colors">
                {isCameraActive ? (
                  <div className="space-y-4">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full max-h-48 object-cover rounded"
                    />
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={capturePhoto}
                        className="bg-[var(--color-terminal-green)] text-black px-4 py-2 font-bold flex items-center gap-2"
                      >
                        <Camera className="w-4 h-4" /> AMBIL FOTO
                      </button>
                      <button
                        onClick={stopCamera}
                        className="border border-[var(--color-terminal-red)] text-[var(--color-terminal-red)] px-4 py-2 font-bold"
                      >
                        BATAL
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={startCamera}
                    className="w-full h-full flex flex-col items-center justify-center"
                  >
                    <Camera className="w-12 h-12 mb-4 text-[var(--color-terminal-amber)]" />
                    <p className="text-[var(--color-terminal-amber)] font-bold mb-2">BUKA KAMERA</p>
                    <p className="text-xs text-[var(--color-terminal-dim)]">
                      Ambil foto langsung dari kamera perangkat
                    </p>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Image Preview & Result */
            <div className="space-y-6">
              {/* Image Preview */}
              <div className="relative border border-[var(--color-terminal-border)] rounded-lg overflow-hidden">
                <img
                  src={uploadedImage}
                  alt="Uploaded plant"
                  className="w-full max-h-64 object-contain bg-black"
                />
                <button
                  onClick={resetDetection}
                  className="absolute top-2 right-2 bg-black/80 text-white p-2 rounded hover:bg-[var(--color-terminal-red)]"
                >
                  <X className="w-4 h-4" />
                </button>
                {isAnalyzing && (
                  <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
                    <div className="text-center">
                      <RefreshCw className="w-8 h-8 mx-auto mb-2 text-[var(--color-terminal-green)] animate-spin" />
                      <p className="text-[var(--color-terminal-green)]">MENANALISIS...</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Detection Results */}
              {result && !isAnalyzing && (
                <div className="space-y-4">
                  {/* Status Banner */}
                  <div className={`p-4 border-l-4 ${
                    (result as any).status === 'unknown'
                      ? 'bg-gray-900/30 border-gray-500'
                      : isHealthy
                      ? 'bg-green-900/30 border-green-500'
                      : disease?.severity === 'critical'
                      ? 'bg-red-900/30 border-red-500'
                      : disease?.severity === 'high'
                      ? 'bg-orange-900/30 border-orange-500'
                      : 'bg-yellow-900/30 border-yellow-500'
                  }`}>
                    <div className="flex items-center gap-3">
                      {(result as any).status === 'unknown' ? (
                        <AlertCircle className="w-6 h-6 text-gray-400" />
                      ) : isHealthy ? (
                        <CheckCircle className="w-6 h-6 text-green-500" />
                      ) : (
                        <AlertTriangle className={`w-6 h-6 ${getSeverityColor(disease?.severity || 'medium')}`} />
                      )}
                      <div>
                        <p className="font-bold text-lg">
                          {(result as any).status === 'unknown'
                            ? 'TIDAK DAPAT MENGIDENTIFIKASI'
                            : isHealthy
                            ? 'TANAMAN SEHAT'
                            : `${disease?.nameId?.toUpperCase() || 'PENYAKIT TERDETEKSI'}`}
                        </p>
                        <p className="text-sm text-[var(--color-terminal-dim)]">
                          {(result as any).status === 'unknown'
                            ? 'Maaf, AI tidak dapat mengidentifikasi penyakit ini dengan keyakinan yang cukup.'
                            : `Tingkat keyakinan: ${Math.round((result.confidence || 0) * 100)}%`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Unknown Status Message */}
                  {(result as any).status === 'unknown' && (result as any).messageIndo && (
                    <div className="border border-gray-500 rounded p-4 bg-gray-900/20">
                      <h3 className="text-sm font-bold text-gray-400 mb-2 flex items-center gap-2">
                        <Info className="w-4 h-4" />
                        ANALISIS AI
                      </h3>
                      <p className="text-sm text-gray-300">{(result as any).messageIndo}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        ⚠️ Silakan konsultasikan dengan ahli pertanian untuk diagnosis yang akurat.
                      </p>
                    </div>
                  )}

                  {/* Plant Part Detection */}
                  {result.imageAnalysis?.detectedPlantPart && result.imageAnalysis.detectedPlantPart !== 'unknown' && (
                    <div className="border border-[var(--color-terminal-border)] rounded p-3">
                      <p className="text-[10px] text-[var(--color-terminal-dim)]">BAGIAN TANAMAN TERDETEKSI:</p>
                      <p className="text-sm font-bold text-[var(--color-terminal-amber)]">
                        {result.imageAnalysis.detectedPlantPart === 'ear' ? '🌽 TONGKOL JAGUNG (Ear)' :
                         result.imageAnalysis.detectedPlantPart === 'cob' ? '🌽 TONGKOL JAGUNG (Cob)' :
                         result.imageAnalysis.detectedPlantPart === 'leaf' ? '🍃 DAUN (Leaf)' :
                         '⚠️ TIDAK DIKETAHUI'}
                      </p>
                    </div>
                  )}

                  {/* Color Analysis */}
                  <div className="border border-[var(--color-terminal-border)] rounded p-4">
                    <h3 className="text-sm font-bold text-[var(--color-terminal-green)] mb-3 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      ANALISIS WARNA & POLA
                    </h3>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mb-4">
                      {Object.entries(result.imageAnalysis?.colorDistribution || {}).map(([color, pct]) => (
                        <div key={color} className="text-center">
                          <div
                            className="h-2 mb-1 rounded"
                            style={{
                              backgroundColor: color === 'green' ? '#22c55e' :
                                             color === 'yellow' ? '#eab308' :
                                             color === 'brown' ? '#a16207' :
                                             color === 'black' ? '#000000' :
                                             color === 'red' ? '#ef4444' :
                                             '#ffffff'
                            }}
                          />
                          <p className="text-[10px] text-[var(--color-terminal-dim)] uppercase">{color}</p>
                          <p className="text-sm font-bold">{Math.round(Number(pct) || 0)}%</p>
                        </div>
                      ))}
                    </div>
                    {result.imageAnalysis?.patterns && result.imageAnalysis.patterns.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-[10px] text-[var(--color-terminal-dim)]">POLA TERDETEKSI:</p>
                        {result.imageAnalysis.patterns.map((pattern, i) => (
                          <p key={i} className="text-xs flex items-center gap-2">
                            <ChevronRight className="w-3 h-3 text-[var(--color-terminal-amber)]" />
                            {pattern}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Disease Details */}
                  {disease && !isHealthy && (
                    <div className="border border-[var(--color-terminal-border)] rounded p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-sm font-bold text-[var(--color-terminal-green)] flex items-center gap-2">
                          <Info className="w-4 h-4" />
                          DETAIL PENYAKIT
                        </h3>
                        <button
                          onClick={() => setShowDetails(!showDetails)}
                          className="text-xs text-[var(--color-terminal-amber)] hover:underline"
                        >
                          {showDetails ? 'SEMBUNYIKAN' : 'LIHAT DETAIL'}
                        </button>
                      </div>

                      {/* Quick Summary */}
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                          <p className="text-[10px] text-[var(--color-terminal-dim)]">KETINGGATAN</p>
                          <p className={`text-sm font-bold ${getSeverityColor(disease.severity)}`}>
                            {getSeverityLabel(disease.severity)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[var(--color-terminal-dim)]">TANAMAN</p>
                          <p className="text-sm font-bold">{disease.cropId}</p>
                        </div>
                      </div>

                      {showDetails && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-terminal-border)]">
                          {/* Description */}
                          <div>
                            <p className="text-xs text-[var(--color-terminal-dim)] mb-1">DESKRIPSI:</p>
                            <p className="text-sm">{disease.descriptionId}</p>
                          </div>

                          {/* Symptoms */}
                          <div>
                            <p className="text-xs text-[var(--color-terminal-dim)] mb-2">GEJALA:</p>
                            <ul className="space-y-1">
                              {disease.symptomsId.map((symptom, i) => (
                                <li key={i} className="text-xs flex items-start gap-2">
                                  <span className="text-[var(--color-terminal-red)] mt-0.5">▸</span>
                                  {symptom}
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Treatment */}
                          <div>
                            <p className="text-xs text-[var(--color-terminal-green)] mb-2 flex items-center gap-2">
                              <AlertCircle className="w-3 h-3" />
                              PENGOBATAN:
                            </p>
                            <ol className="space-y-2">
                              {disease.treatmentId.map((treatment, i) => (
                                <li key={i} className="text-xs flex items-start gap-2">
                                  <span className="bg-[var(--color-terminal-green)] text-black w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
                                    {i + 1}
                                  </span>
                                  {treatment}
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Prevention */}
                          <div className="bg-[var(--color-terminal-panel)] p-3 rounded">
                            <p className="text-xs text-[var(--color-terminal-amber)] mb-1">PENCEGAHAN:</p>
                            <p className="text-xs">{disease.preventionId}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Healthy Recommendations */}
                  {isHealthy && result.imageAnalysis?.recommendations && result.imageAnalysis.recommendations.length > 0 && (
                    <div className="border border-[var(--color-terminal-green)] rounded p-4 bg-green-900/20">
                      <h3 className="text-sm font-bold text-[var(--color-terminal-green)] mb-3 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        TANAMAN SEHAT - SARAN PERAWATAN
                      </h3>
                      <ul className="space-y-2">
                        {result.imageAnalysis.recommendations.map((rec, i) => (
                          <li key={i} className="text-xs flex items-start gap-2">
                            <span className="text-[var(--color-terminal-green)]">✓</span>
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Alternative Matches */}
                  {result.alternativeMatches && result.alternativeMatches.length > 0 && !isHealthy && (
                    <div className="border border-[var(--color-terminal-border)] rounded p-4">
                      <p className="text-xs text-[var(--color-terminal-dim)] mb-2">KEMUNGKINAN LAIN:</p>
                      <div className="space-y-2">
                        {result.alternativeMatches.slice(0, 3).map((match, i) => (
                          <div key={i} className="flex justify-between items-center text-xs border-b border-[var(--color-terminal-border)] pb-2 last:border-0 last:pb-0">
                            <span>{match.disease.nameId}</span>
                            <span className="text-[var(--color-terminal-dim)]">{Math.round(match.confidence * 100)}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={resetDetection}
                      className="flex-1 border border-[var(--color-terminal-green)] text-[var(--color-terminal-green)] py-2 font-bold hover:bg-[var(--color-terminal-green)] hover:text-black transition-colors"
                    >
                      <RefreshCw className="w-4 h-4 inline mr-2" />
                      DETEKSI ULANG
                    </button>
                    <button
                      onClick={() => {
                        const report = generateReport(result, selectedCrop);
                        downloadReport(report);
                      }}
                      className="flex-1 bg-[var(--color-terminal-border)] text-[var(--color-terminal-green)] py-2 font-bold hover:bg-[var(--color-terminal-green)] hover:text-black transition-colors"
                    >
                      <Download className="w-4 h-4 inline mr-2" />
                      UNDUH LAPORAN
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-900/30 border border-red-500 text-red-400 p-4 rounded">
                  <p className="font-bold">ERROR:</p>
                  <p className="text-sm">{error}</p>
                </div>
              )}
            </div>
          )}

          {/* Info Box */}
          <div className="text-[10px] text-[var(--color-terminal-dim)] bg-[var(--color-terminal-panel)] p-3 rounded border border-[var(--color-terminal-border)]">
            <p className="font-bold text-[var(--color-terminal-amber)] mb-2">TIPS DETEKSI YANG LEBIH AKURAT:</p>
            <ul className="space-y-1">
              <li>• Ambil foto pada kondisi cahaya yang baik (tidak terlalu gelap/terang)</li>
              <li>• Fokus pada bagian daun/buah yang terlihat sakit</li>
              <li>• Hindari bayangan dan pantulan cahaya</li>
              <li>• Pastikan jarak foto cukup dekat untuk detail yang jelas</li>
            </ul>
            <p className="font-bold text-[var(--color-terminal-green)] mt-2 mb-1">TRANSPARANSI AI:</p>
            <p>• AI akan jujur mengatakan "Tidak Dapat Mengidentifikasi" ketika tidak yakin</p>
            <p>• Hasil di bawah 55% keyakinan tidak akan ditampilkan untuk menghindari kesalahan</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function generateReport(result: any, cropType: string): string {
  if (!result) return '';

  const date = new Date().toLocaleString('id-ID');
  const isHealthy = result.imageAnalysis?.healthy ?? false;
  const disease = result?.disease;

  let report = `
╔══════════════════════════════════════════════════════════════╗
║           LAPORAN DETEKSI PENYAKIT TANAMAN                    ║
║           AGRI TERMINAL - CROP DISEASE DETECTION               ║
╠══════════════════════════════════════════════════════════════╣
║ Tanggal: ${date.padEnd(56)}║
║ Jenis Tanaman: ${cropType.toUpperCase().padEnd(47)}║
╠══════════════════════════════════════════════════════════════╣
`;

  if (isHealthy) {
    report += `
║ STATUS: TANAMAN SEHAT                                         ║
║                                                               ║
║ Tanaman tampak dalam kondisi sehat.                          ║
║ Tetap pantau secara berkala untuk deteksi dini.              ║
`;
  } else if (disease) {
    report += `
║ STATUS: PENYAKIT TERDETEKSI                                  ║
║                                                               ║
║ Nama Penyakit: ${disease.nameId.padEnd(40)}║
║ Tingkat: ${getSeverityLabel(disease.severity).padEnd(47)}║
║ Keyakinan: ${Math.round((result.confidence || 0) * 100)}%${' '.repeat(43)}║
║                                                               ║
║ DESKRIPSI:                                                     ║
║ ${disease.descriptionId.substring(0, 54).padEnd(54)}║
${disease.descriptionId.substring(54).padEnd(57) + '║'}
║                                                               ║
║ GEJALA:                                                       ║
`;
    disease.symptomsId.forEach((symptom, i) => {
      const num = i + 1;
      const prefix = ` ${num}. `;
      report += `║${prefix}${symptom.substring(0, 53).padEnd(53 - prefix.length)}║\n`;
    });

    report += `
║                                                               ║
║ PENGOBATAN:                                                   ║
`;
    disease.treatmentId.forEach((treatment, i) => {
      const num = i + 1;
      const prefix = ` ${num}. `;
      report += `║${prefix}${treatment.substring(0, 53).padEnd(53 - prefix.length)}║\n`;
    });

    report += `
║                                                               ║
║ PENCEGAHAN:                                                   ║
║ ${disease.preventionId.substring(0, 54).padEnd(54)}║
${disease.preventionId.substring(54).padEnd(57) + '║'}
`;
  }

  report += `
║ ANALISIS WARNA:                                               ║
║   Hijau: ${Math.round((result.imageAnalysis?.colorDistribution?.green || 0))}%   Kuning: ${Math.round((result.imageAnalysis?.colorDistribution?.yellow || 0))}%   Cokelat: ${Math.round((result.imageAnalysis?.colorDistribution?.brown || 0))}%  ║
║                                                               ║
║══════════════════════════════════════════════════════════════
║ Disclaimer: Hasil deteksi AI hanya sebagai referensi.       ║
║ Konsultasikan dengan ahli pertanian untuk diagnosis pasti.  ║
══════════════════════════════════════════════════════════════
`;

  return report;
}

function downloadReport(report: string) {
  const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `laporan-penyakit-${Date.now()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
