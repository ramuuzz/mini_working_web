const peers = {}; // userId -> RTCPeerConnection
const localStreamConfig = { video: true, audio: true };
let localStream;
let screenStream;
let isScreenSharing = false;

const iceServers = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
    ]
};

async function startLocalStream() {
    try {
        localStream = await navigator.mediaDevices.getUserMedia(localStreamConfig);
        addLocalVideo(localStream);
    } catch (error) {
        console.error('Error accessing media devices:', error);

        let msg = 'Could not access media devices.';
        if (error.name === 'NotAllowedError') {
            msg = 'Permissions denied. Please allow camera and microphone access.';
        } else if (error.name === 'NotFoundError') {
            msg = 'No camera/microphone found.';
        } else if (error.name === 'NotReadableError') {
            msg = 'Camera/Microphone may be in use by another application.';
        }

        // Show error on UI
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = 'position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: #ea4335; color: white; padding: 1rem; border-radius: 8px; z-index: 1000;';
        errorDiv.innerText = `${msg} (${error.name})`;
        document.body.appendChild(errorDiv);
    }
}

function createPeerConnection(targetId) {
    const pc = new RTCPeerConnection(iceServers);

    pc.onicecandidate = (event) => {
        if (event.candidate) {
            sendSignal('ice-candidate', { candidate: event.candidate }, targetId);
        }
    };

    pc.ontrack = (event) => {
        if (!document.getElementById(`video-${targetId}`)) {
            addRemoteVideo(event.streams[0], targetId);
        }
    };

    // Add local tracks to peer connection
    localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
    });

    peers[targetId] = pc;
    return pc;
}

// 1. New user joins -> verify we are already in room? 
// Actually, 'user-joined' means someone ELSE joined. We should initiate the offer.
async function handleUserJoined(newUserId) {
    console.log('User joined:', newUserId);
    const pc = createPeerConnection(newUserId);

    // Create offer
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    sendSignal('offer', { sdp: offer }, newUserId);
}

// 2. We joined and received an offer from existing users?
// The backend broadcasts 'user-joined' to existing users. existing users send 'offer' to us.
async function handleOffer(message) {
    const senderId = message.sender;
    const sdp = message.payload.sdp;

    console.log('Received offer from:', senderId);
    let pc = peers[senderId];
    if (!pc) {
        pc = createPeerConnection(senderId);
    }

    await pc.setRemoteDescription(new RTCSessionDescription(sdp));

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    sendSignal('answer', { sdp: answer }, senderId);
}

async function handleAnswer(message) {
    const senderId = message.sender;
    const sdp = message.payload.sdp;

    console.log('Received answer from:', senderId);
    const pc = peers[senderId];
    if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    }
}

async function handleIceCandidate(message) {
    const senderId = message.sender;
    const candidate = message.payload.candidate;

    const pc = peers[senderId];
    if (pc) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
}

function handleUserLeft(userId) {
    console.log('User left:', userId);
    if (peers[userId]) {
        peers[userId].close();
        delete peers[userId];
    }
    removeRemoteVideo(userId);
}

// Control functions
function toggleMic() {
    const audioTrack = localStream.getAudioTracks()[0];
    if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        updateMicIcon(audioTrack.enabled);
    }
}

function toggleCamera() {
    const videoTrack = localStream.getVideoTracks()[0];
    if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        updateCameraIcon(videoTrack.enabled);
    }
}

async function toggleScreenShare() {
    if (!isScreenSharing) {
        try {
            screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });

            // Replace video track in all peer connections
            const screenTrack = screenStream.getVideoTracks()[0];

            for (const userId in peers) {
                const pc = peers[userId];
                const sender = pc.getSenders().find(s => s.track.kind === 'video');
                if (sender) {
                    sender.replaceTrack(screenTrack);
                }
            }

            // Update local view
            updateLocalVideo(screenStream);
            isScreenSharing = true;

            screenTrack.onended = () => {
                toggleScreenShare(); // Revert when user stops sharing via browser UI
            };

        } catch (e) {
            console.error(e);
        }
    } else {
        // Revert to camera
        const cameraTrack = localStream.getVideoTracks()[0];

        for (const userId in peers) {
            const pc = peers[userId];
            const sender = pc.getSenders().find(s => s.track.kind === 'video');
            if (sender) {
                sender.replaceTrack(cameraTrack);
            }
        }

        updateLocalVideo(localStream);
        if (screenStream) {
            screenStream.getTracks().forEach(track => track.stop());
        }
        isScreenSharing = false;
    }
}

// Cleanup
function leaveRoom() {
    for (const userId in peers) {
        peers[userId].close();
    }
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
    }
    window.location.href = 'index.html';
}
