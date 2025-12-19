"use client"

import type React from "react"
import { useState, useRef, useEffect, useCallback } from "react"
import { ChevronDown, Play } from "lucide-react"

interface VideoPlayerProps {
    src?: string
    mode: string
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ src = "", mode = "" }) => {
    const [isPlaying, setIsPlaying] = useState(false)
    const [progress, setProgress] = useState(0)
    const [animatedProgress, setAnimatedProgress] = useState(0)
    const [animatedValue, setAnimatedValue] = useState(0)
    const videoRef = useRef<HTMLVideoElement>(null)
    const [showPlaceholder, setShowPlaceholder] = useState(true)
    const [hasStartedOnce, setHasStartedOnce] = useState(false)
    const [audioActivated, setAudioActivated] = useState(false)
    const [videoEnded, setVideoEnded] = useState(false)

    // Add these new state variables to the VideoPlayer component
    const [showCustomMenu, setShowCustomMenu] = useState(false)
    const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 })

    const updateProgress = useCallback(() => {
        if (videoRef.current) {
            const videoProgress = (videoRef.current.currentTime / videoRef.current.duration) * 100
            setProgress(videoProgress)

            let animatedValue
            if (videoProgress <= 70) {
                animatedValue = videoProgress * 1.3
            } else {
                const remainingProgress = videoProgress - 70
                animatedValue = 91 + remainingProgress * 0.3
            }
            setAnimatedProgress(Math.min(animatedValue, 100))
        }
    }, [])

    useEffect(() => {
        const video = videoRef.current
        if (!video) return

        video.muted = true
        video.play().catch((error) => {
            console.error("Autoplay foi impedido:", error)
        })

        video.addEventListener("timeupdate", updateProgress)

        return () => {
            video.removeEventListener("timeupdate", updateProgress)
        }
    }, [updateProgress])

    const handleVideoClick = () => {
        if (videoRef.current) {
            if (videoEnded) {
                return // Don't do anything when video has ended, let user interact with arrows
            } else if (!audioActivated) {
                videoRef.current.muted = false
                videoRef.current.currentTime = 0
                videoRef.current.play()
                setAudioActivated(true)
                setShowPlaceholder(false)
                setHasStartedOnce(true)
                setIsPlaying(true)
            } else {
                if (isPlaying) {
                    videoRef.current.pause()
                } else {
                    videoRef.current.play()
                }
                setIsPlaying(!isPlaying)
            }
        }
    }

    const handleArrowClick = () => {
        const planosSection = document.getElementById("planos-section")
        if (planosSection) {
            planosSection.scrollIntoView({ behavior: "smooth" })
        }
    }

    // Add this new function to handle right-click events
    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault()
        setMenuPosition({ x: e.clientX, y: e.clientY })
        setShowCustomMenu(true)
    }

    // Add this function to close the custom menu
    const closeCustomMenu = () => {
        setShowCustomMenu(false)
    }

    if (!src) {
        return null
    }
    if (!mode) {
        mode = "1"
    }

    // Add onContextMenu event handler to the main container div and add the custom menu JSX
    return (
        <div
            style={{ backgroundColor: '#00000078' }}
            className="relative w-full aspect-video rounded-xl overflow-hidden shadow-2xl"
            onClick={handleVideoClick}
            onContextMenu={handleContextMenu}
        >
            <video
                ref={videoRef}
                src={src}
                className="w-full h-full object-cover transition-all duration-300"
                loop={false}
                playsInline
                disablePictureInPicture
                controlsList="nodownload nofullscreen noremoteplayback"
                onContextMenu={(e) => e.preventDefault()}
                onEnded={() => setVideoEnded(true)}
            />
            <div
                className="absolute bottom-0 left-0 right-0 h-1 bg-red-600 transition-all duration-300 ease-out"
                style={{ width: `${animatedProgress}%` }}
            ></div>
            {(showPlaceholder || (!isPlaying && hasStartedOnce)) && !videoEnded && (
                <div style={{ backgroundColor: '#00000078' }} className="absolute inset-0 bg-opacity-40 flex items-center justify-center">
                    <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 md:p-8 shadow-xl flex flex-col items-center gap-3 md:gap-4 max-w-xs w-full mx-4">
                        {!audioActivated && (
                            <>
                                {mode === "1" && (
                                    <p className="text-gray-900 text-base md:text-lg font-semibold text-center">
                                        Veja como funciona
                                    </p>
                                )}
                                {mode === "2" && (
                                    <p className="text-gray-900 text-base md:text-lg font-semibold text-center">
                                        Veja um vídeo personalizado pronto
                                    </p>
                                )}
                            </>
                        )}

                        <div className="bg-red-600 rounded-full p-3 md:p-4 hover:bg-red-700 transition-colors">
                            <Play className="text-white w-6 h-6 md:w-8 md:h-8 fill-white" />
                        </div>
                        {!audioActivated && <p className="text-gray-600 text-sm md:text-base text-center">Aperte no Play</p>}
                    </div>
                </div>
            )}
            {videoEnded && (
                <div style={{ backgroundColor: '#00000078' }} className="absolute inset-0 bg-opacity-50 flex items-center justify-center">
                    <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 md:p-8 shadow-xl flex flex-col items-center gap-4 max-w-sm w-full mx-4">
                        <p className="text-gray-900 text-base md:text-lg font-semibold text-center">
                            Toque abaixo para adquirir o seu agora
                        </p>
                        <div className="bg-red-600 rounded-full p-3">
                            <ChevronDown className="text-white animate-bounce w-6 h-6 md:w-8 md:h-8" />
                        </div>
                    </div>
                </div>
            )}

            {showCustomMenu && (
                <div
                    className="fixed bg-white border border-gray-200 rounded-lg shadow-xl py-1 z-50"
                    style={{ top: menuPosition.y, left: menuPosition.x }}
                >
                    <button
                        className="w-full text-left px-4 py-2 text-gray-900 hover:bg-red-50 transition-colors text-sm font-medium"
                        onClick={closeCustomMenu}
                    >
                        Reportar um Problema
                    </button>
                </div>
            )}

            {showCustomMenu && <div className="fixed inset-0 z-40" onClick={closeCustomMenu} />}
        </div>
    )
}

export default VideoPlayer
