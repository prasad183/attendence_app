"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "../../../components/Toast";
import Navigation from "../../../components/Navigation";

export default function RegisterStudent() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImages, setCapturedImages] = useState<string[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isLoadingCamera, setIsLoadingCamera] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    rollNo: "",
    class: "",
    email: "",
    phone: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const captureImage = async () => {
    if (!videoRef.current || !canvasRef.current) {
      alert("Camera is not ready. Please start the camera first.");
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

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

            // Convert to image
            const imageData = canvas.toDataURL("image/jpeg", 0.9);
            
            // Validate image data
            if (!imageData || imageData === "data:," || imageData.length < 100) {
              console.error("Invalid image data:", imageData?.substring(0, 50));
              // Continue to retry
            } else {
              // Success! Add to captured images
              setCapturedImages(prev => {
                const newImages = [...prev, imageData];
                console.log(`✅ Image captured! Total: ${newImages.length}`);
                return newImages;
              });
              
              // Visual feedback
              setIsCapturing(true);
              setTimeout(() => setIsCapturing(false), 300);
              return; // Success, exit function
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

    // If we get here, capture failed
    alert("Unable to capture image. Please try again.");
  };

  const removeImage = (index: number) => {
    setCapturedImages(capturedImages.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (capturedImages.length === 0) {
      alert("Please capture at least one face image");
      return;
    }

    setIsSubmitting(true);

    try {
      // Convert base64 images to File objects
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("rollNo", formData.rollNo);
      formDataToSend.append("class", formData.class);
      formDataToSend.append("email", formData.email);
      formDataToSend.append("phone", formData.phone);

      // Convert base64 to Blob and append as files
      for (let i = 0; i < capturedImages.length; i++) {
        const base64Data = capturedImages[i].split(",")[1];
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let j = 0; j < byteCharacters.length; j++) {
          byteNumbers[j] = byteCharacters.charCodeAt(j);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: "image/jpeg" });
        formDataToSend.append("faces", blob, `face-${i}.jpg`);
      }

      // Get auth token from localStorage
      const token = localStorage.getItem("token");
      
      if (!token) {
        toast.error("Authentication required. Please log in again.");
        router.push("/dashboard");
        return;
      }

      const response = await fetch("http://localhost:5000/api/students", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formDataToSend,
      });

      if (response.ok) {
        toast.success("Student registered successfully!");
        router.push("/dashboard/students");
      } else {
        let errorMessage = "Failed to register student";
        try {
          const error = await response.json();
          errorMessage = error.message || error.error || errorMessage;
          console.error("Registration error:", error);
        } catch (parseError) {
          console.error("Error parsing response:", parseError);
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        toast.error(errorMessage);
      }
    } catch (error: any) {
      console.error("Error registering student:", error);
      const errorMessage = error.message || "Failed to register student. Please check your connection and try again.";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <Navigation />
      <div className="p-6">
        <div className="mx-auto max-w-4xl">

        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
          <h1 className="mb-6 text-3xl font-bold text-white">
            Register New Student
          </h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Student Information */}
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  placeholder="Student Name"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Roll Number *
                </label>
                <input
                  type="text"
                  required
                  value={formData.rollNo}
                  onChange={(e) =>
                    setFormData({ ...formData, rollNo: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  placeholder="Roll Number"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Class *
                </label>
                <input
                  type="text"
                  required
                  value={formData.class}
                  onChange={(e) =>
                    setFormData({ ...formData, class: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  placeholder="Class"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  placeholder="email@example.com"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Phone
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  placeholder="Phone Number"
                />
              </div>
            </div>

            {/* Camera Section */}
            <div className="rounded-lg border border-white/10 bg-white/5 p-6">
              <h2 className="mb-4 text-xl font-semibold text-white">
                Capture Face Images *
              </h2>
              <p className="mb-4 text-sm text-gray-400">
                Capture at least one face image. Multiple angles recommended.
              </p>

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
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={isLoadingCamera}
                  className="rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-3 font-semibold text-white transition-all hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoadingCamera ? (
                    <span className="flex items-center gap-2">
                      <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Starting Camera...
                    </span>
                  ) : (
                    "📷 Start Camera"
                  )}
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="relative overflow-hidden rounded-lg bg-black">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full max-h-[500px] object-contain bg-black"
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
                    {isCapturing && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <div className="rounded-full bg-white p-4">
                          <svg className="h-12 w-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      </div>
                    )}
                    {isLoadingCamera && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <div className="text-white">Loading camera...</div>
                      </div>
                    )}
                    <canvas 
                      ref={canvasRef}
                      width={640}
                      height={480}
                      style={{ display: 'none' }}
                    />
                  </div>

                  {/* Camera Ready Indicator */}
                  {isCameraReady && (
                    <div className="flex items-center gap-2 rounded-lg bg-green-500/20 border border-green-500/50 p-3 text-green-400">
                      <svg className="h-5 w-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-sm font-medium">Camera is ready! Capture multiple images from different angles.</span>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={captureImage}
                      disabled={!isCameraReady || isCapturing}
                      className="flex-1 rounded-lg bg-green-600 px-4 py-3 font-semibold text-white transition-all hover:bg-green-500 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {isCapturing ? "Capturing..." : `Capture Image (${capturedImages.length} captured)`}
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white transition-all hover:bg-white/10"
                    >
                      Stop Camera
                    </button>
                  </div>
                </div>
              )}

              {/* Captured Images */}
              {capturedImages.length > 0 && (
                <div className="mt-6">
                  <h3 className="mb-3 text-sm font-medium text-gray-300">
                    Captured Images ({capturedImages.length})
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    {capturedImages.map((img, index) => (
                      <div key={index} className="relative">
                        <img
                          src={img}
                          alt={`Capture ${index + 1}`}
                          className="h-32 w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute right-2 top-2 rounded-full bg-red-600 p-1 text-white hover:bg-red-500"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-3 font-semibold text-white transition-all hover:from-purple-500 hover:to-blue-500 disabled:opacity-50"
              >
                {isSubmitting ? "Registering..." : "Register Student"}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="rounded-lg border border-white/10 bg-white/5 px-6 py-3 text-white transition-all hover:bg-white/10"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
        </div>
      </div>
    </div>
  );
}

