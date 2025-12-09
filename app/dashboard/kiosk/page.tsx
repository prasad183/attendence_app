"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "../../components/Toast";
import Navigation from "../../components/Navigation";

export default function KioskMode() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isLoadingCamera, setIsLoadingCamera] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [lastResult, setLastResult] = useState<{
    matched: boolean;
    student?: { name: string; rollNo: string; class: string };
    message: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  const startCamera = async () => {
    setIsLoadingCamera(true);
    setCameraError(null);
    setIsCameraReady(false);
    setLastResult(null);
    
    try {
      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API is not supported in this browser");
      }

      // Request webcam (user-facing camera)
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user", // Front-facing camera (webcam)
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setStream(mediaStream);
      
      // Wait a bit for React to update the DOM with the video element
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Set video source and wait for it to be ready
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        
        // Wait for video metadata to load and ensure it plays
        await new Promise<void>((resolve, reject) => {
          if (!videoRef.current) {
            reject(new Error("Video element not found"));
            return;
          }

          const video = videoRef.current;
          let resolved = false;
          
          const handleLoadedMetadata = async () => {
            if (resolved) return; // Prevent multiple calls
            try {
              // Ensure video plays
              if (video.paused) {
                await video.play();
              }
              // Wait a bit for video to actually start playing
              await new Promise(resolve => setTimeout(resolve, 200));
              
              // Verify video has valid dimensions
              if (video.videoWidth > 0 && video.videoHeight > 0 && !video.paused) {
                setIsCameraReady(true);
                console.log("✅ Camera is ready for capture");
                resolved = true;
                resolve();
              } else {
                // Retry after a short delay
                setTimeout(() => {
                  if (video.videoWidth > 0 && video.videoHeight > 0) {
                    setIsCameraReady(true);
                    console.log("✅ Camera is ready for capture");
                    resolved = true;
                    resolve();
                  } else {
                    reject(new Error("Video did not start properly"));
                  }
                }, 500);
              }
            } catch (playError) {
              console.error("Error playing video:", playError);
              if (!resolved) {
                resolved = true;
                reject(playError);
              }
            }
          };

          // If metadata is already loaded, handle immediately
          if (video.readyState >= video.HAVE_METADATA) {
            handleLoadedMetadata();
          } else {
            video.onloadedmetadata = handleLoadedMetadata;
            // Fallback timeout
            setTimeout(() => {
              if (!resolved && video.readyState >= video.HAVE_METADATA) {
                handleLoadedMetadata();
              } else if (!resolved) {
                resolved = true;
                reject(new Error("Video metadata loading timeout"));
              }
            }, 5000);
          }
        });
      } else {
        throw new Error("Video element not available");
      }
    } catch (error: any) {
      console.error("Error accessing camera:", error);
      let errorMessage = "Failed to access camera. ";
      
      if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
        errorMessage += "Please allow camera permissions in your browser settings.";
      } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
        errorMessage += "No camera found. Please connect a camera.";
      } else if (error.name === "NotReadableError" || error.name === "TrackStartError") {
        errorMessage += "Camera is being used by another application.";
      } else {
        errorMessage += error.message || "Unknown error occurred.";
      }
      
      setCameraError(errorMessage);
      alert(errorMessage);
    } finally {
      setIsLoadingCamera(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
      setIsCameraReady(false);
    }
  };

  const captureAndRecognize = async () => {
    if (!videoRef.current || !canvasRef.current) {
      alert("Camera is not ready. Please start the camera first.");
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    let base64Data: string | null = null;
    
    // Wait for video to be ready with retries
    let attempts = 0;
    const maxAttempts = 30; // 3 seconds max wait

    while (attempts < maxAttempts) {
      // Check if video has valid dimensions
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        // Ensure video is playing
        if (video.paused || video.ended) {
          try {
            await video.play();
            // Wait a bit for video to start playing
            await new Promise(resolve => setTimeout(resolve, 100));
          } catch (err) {
            console.error("Error playing video:", err);
            // Continue to retry
          }
        }

        // Check video ready state - need at least current data
        if (video.readyState >= video.HAVE_CURRENT_DATA) {
          // Try to capture
          try {
            const context = canvas.getContext("2d");
            if (!context) {
              throw new Error("Failed to get canvas context");
            }

            // Set canvas dimensions to match video
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            // Draw video frame to canvas
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            // Convert to base64
            const imageData = canvas.toDataURL("image/jpeg", 0.9);
            
            // Validate image data
            if (!imageData || imageData === "data:," || imageData.length < 100) {
              console.error("Invalid image data:", imageData?.substring(0, 50));
              // Continue to retry
            } else {
              base64Data = imageData.split(",")[1];
              // Success! Break out of retry loop
              break;
            }
          } catch (error) {
            console.error("Error capturing image:", error);
            // Continue to retry
          }
        }
      }

      attempts++;
      if (attempts >= maxAttempts) {
        alert("Unable to capture image. Please ensure the camera is showing video and try again.");
        return;
      }
      
      // Wait a bit before retrying
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // If we get here without base64Data, capture failed
    if (!base64Data) {
      alert("Unable to capture image. Please try again.");
      return;
    }

    setIsProcessing(true);
    setLastResult(null);

    try {
      // Call attendance API
      const response = await fetch("http://localhost:5000/api/attendance/mark", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageBase64: base64Data,
          timestamp: new Date().toISOString(),
          kioskId: "web-kiosk-1",
        }),
      });

      // Check if response is ok
      if (!response.ok) {
        let errorMessage = "Failed to mark attendance";
        let showServiceError = false;
        
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.error || errorMessage;
          
          // Check if it's a face service error
          if (response.status === 503 || response.status === 504 || 
              errorMessage.includes('face recognition service') ||
              errorMessage.includes('not available') ||
              errorMessage.includes('Connection refused')) {
            showServiceError = true;
            errorMessage = "Face recognition service is not available. Please ensure the service is running on port 5001.";
          }
          
          console.error("Attendance API error:", errorData);
        } catch (parseError) {
          console.error("Error parsing error response:", parseError);
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        
        setLastResult({
          matched: false,
          message: errorMessage,
        });
        
        if (showServiceError) {
          toast.error(errorMessage + " Check the console for details.");
        } else {
          toast.error(errorMessage);
        }
        return;
      }

      const result = await response.json();
      console.log("Attendance API response:", result);

      // Check if face was recognized and attendance was marked
      if (result.matched && result.student) {
        setLastResult({
          matched: true,
          student: result.student,
          message: result.message || "Attendance marked successfully!",
        });
        toast.success(`✅ Attendance marked for ${result.student.name}`);
      } else if (result.matched === false) {
        // Face not recognized
        setLastResult({
          matched: false,
          message: result.message || "Face not recognized. Please register first.",
        });
        toast.warning(result.message || "Face not recognized. Please register first.");
      } else {
        // Unexpected response format
        console.warn("Unexpected response format:", result);
        setLastResult({
          matched: false,
          message: "Unexpected response from server. Please try again.",
        });
        toast.error("Unexpected response from server. Please try again.");
      }
    } catch (error: any) {
      console.error("Error recognizing face:", error);
      const errorMessage = error.message || "Error processing image. Please try again.";
      setLastResult({
        matched: false,
        message: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <Navigation />
      <div className="p-6">
        <div className="mx-auto max-w-4xl">

        <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-white/5 p-8 backdrop-blur-xl shadow-2xl">
          <div className="mb-6 text-center">
            <h1 className="mb-2 text-4xl font-bold text-white">Kiosk Mode</h1>
            <p className="text-gray-400">
              Capture face to mark attendance automatically
            </p>
          </div>

          {cameraError && (
            <div className="mb-4 rounded-lg border border-red-500/50 bg-red-500/10 p-4 text-red-300">
              <div className="flex items-center gap-2">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm">{cameraError}</span>
              </div>
            </div>
          )}

          {!stream ? (
            <div className="text-center">
              <button
                onClick={startCamera}
                disabled={isLoadingCamera}
                className="group relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-600 to-blue-600 px-12 py-6 text-xl font-semibold text-white shadow-lg shadow-purple-500/25 transition-all hover:from-purple-500 hover:to-blue-500 hover:shadow-xl hover:shadow-purple-500/40 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <span className="relative flex items-center justify-center gap-3">
                  {isLoadingCamera ? (
                    <>
                      <svg className="h-6 w-6 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Starting Camera...
                    </>
                  ) : (
                    <>
                      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Start Attendance
                    </>
                  )}
                </span>
              </button>
              <p className="mt-4 text-sm text-gray-400">
                Click the button above to start the camera and begin marking attendance
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="relative overflow-hidden rounded-2xl bg-black border-4 border-white/20 shadow-2xl">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full max-h-[600px] object-contain bg-black"
                  style={{ transform: "scaleX(-1)" }} // Mirror for webcam (front-facing)
                  onLoadedMetadata={() => {
                    console.log("Video metadata loaded");
                    if (videoRef.current && videoRef.current.paused) {
                      videoRef.current.play().catch(console.error);
                    }
                  }}
                  onCanPlay={() => {
                    console.log("Video can play");
                    if (videoRef.current && videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
                      if (videoRef.current.paused) {
                        videoRef.current.play().catch(console.error);
                      }
                    }
                  }}
                  onPlaying={() => {
                    console.log("Video is playing");
                    if (videoRef.current && videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
                      setIsCameraReady(true);
                      console.log("✅ Camera is ready for capture");
                    }
                  }}
                  onError={(e) => {
                    console.error("Video error:", e);
                    setCameraError("Error loading video stream. Please try restarting the camera.");
                  }}
                />
                <canvas ref={canvasRef} className="hidden" />
                {isLoadingCamera && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <div className="text-white">Loading camera...</div>
                  </div>
                )}
                {isProcessing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm">
                    <div className="text-center">
                      <div className="mb-4 inline-block h-16 w-16 animate-spin rounded-full border-4 border-white/20 border-t-purple-500" />
                      <p className="text-xl font-semibold text-white">Processing...</p>
                      <p className="mt-2 text-sm text-gray-300">Recognizing face</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Camera Ready Indicator */}
              {isCameraReady && (
                <div className="flex items-center gap-2 rounded-lg bg-green-500/20 border border-green-500/50 p-3 text-green-400">
                  <svg className="h-5 w-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-sm font-medium">Camera is ready! Position your face and capture.</span>
                </div>
              )}

              <div className="flex gap-4">
                <button
                  onClick={captureAndRecognize}
                  disabled={!isCameraReady || isProcessing}
                  className="group relative flex-1 overflow-hidden rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 px-8 py-5 text-xl font-semibold text-white shadow-lg shadow-green-500/25 transition-all hover:from-green-500 hover:to-emerald-500 hover:shadow-xl hover:shadow-green-500/40 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  <span className="relative flex items-center justify-center gap-3">
                    {isProcessing ? (
                      <>
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        Capture & Mark Attendance
                      </>
                    )}
                  </span>
                </button>
                <button
                  onClick={stopCamera}
                  className="rounded-xl border border-white/10 bg-white/5 px-6 py-5 text-white transition-all hover:bg-white/10 hover:border-white/20"
                >
                  Stop Camera
                </button>
              </div>

              {lastResult && (
                <div
                  className={`animate-fade-in rounded-2xl border-2 p-6 backdrop-blur-xl shadow-lg ${
                    lastResult.matched
                      ? "border-green-500/50 bg-gradient-to-br from-green-500/20 to-green-600/20"
                      : "border-red-500/50 bg-gradient-to-br from-red-500/20 to-red-600/20"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-16 w-16 items-center justify-center rounded-full text-3xl shadow-lg ${
                        lastResult.matched
                          ? "bg-green-500/30 text-green-400 animate-pulse-glow"
                          : "bg-red-500/30 text-red-400"
                      }`}
                    >
                      {lastResult.matched ? (
                        <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <div
                        className={`text-xl font-bold ${
                          lastResult.matched ? "text-green-300" : "text-red-300"
                        }`}
                      >
                        {lastResult.message}
                      </div>
                      {lastResult.matched && lastResult.student && (
                        <div className="mt-3 space-y-1">
                          <div className="flex items-center gap-2 text-sm text-gray-200">
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span className="font-semibold">{lastResult.student.name}</span>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-gray-300">
                            <span>Roll No: {lastResult.student.rollNo}</span>
                            <span>•</span>
                            <span>Class: {lastResult.student.class}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}

