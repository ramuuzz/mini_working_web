function addLocalVideo(stream) {
    const videoGrid = document.getElementById('video-grid');
    const existingLocal = document.getElementById('local-video-container');
    if (existingLocal) existingLocal.remove();

    const container = document.createElement('div');
    container.className = 'video-tile';
    container.id = 'local-video-container';

    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true; // Important for some browsers
    video.muted = true; // Mute local video

    video.play().catch(e => console.error('Error playing local video:', e));

    const label = document.createElement('div');
    label.className = 'video-label';
    label.innerText = 'You';

    container.appendChild(video);
    container.appendChild(label);
    videoGrid.appendChild(container);
}

function updateLocalVideo(stream) {
    const container = document.getElementById('local-video-container');
    if (container) {
        const video = container.querySelector('video');
        video.srcObject = stream;
    }
}

function addRemoteVideo(stream, userId) {
    const videoGrid = document.getElementById('video-grid');
    if (document.getElementById(`video-${userId}`)) return;

    const container = document.createElement('div');
    container.className = 'video-tile';
    container.id = `video-${userId}`;

    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;

    video.play().catch(e => console.error('Error playing remote video:', e));

    const label = document.createElement('div');
    label.className = 'video-label';
    label.innerText = userId;

    container.appendChild(video);
    container.appendChild(label);
    videoGrid.appendChild(container);
}

function removeRemoteVideo(userId) {
    const element = document.getElementById(`video-${userId}`);
    if (element) {
        element.remove();
    }
}

function updateMicIcon(enabled) {
    const btn = document.getElementById('mic-btn');
    const icon = btn.querySelector('.material-icons');
    if (enabled) {
        btn.classList.remove('danger');
        icon.innerText = 'mic';
    } else {
        btn.classList.add('danger');
        icon.innerText = 'mic_off';
    }
}

function updateCameraIcon(enabled) {
    const btn = document.getElementById('camera-btn');
    const icon = btn.querySelector('.material-icons');
    if (enabled) {
        btn.classList.remove('danger');
        icon.innerText = 'videocam';
    } else {
        btn.classList.add('danger');
        icon.innerText = 'videocam_off';
    }
}
