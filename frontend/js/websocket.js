const API_URL = 'ws://localhost:8000/ws';
let ws;

function connectWebSocket(roomId, userId) {
    ws = new WebSocket(`${API_URL}/${roomId}/${userId}`);

    ws.onopen = () => {
        console.log('Connected to signaling server');
    };

    ws.onmessage = async (event) => {
        const message = JSON.parse(event.data);
        console.log('Received:', message.type);

        switch (message.type) {
            case 'user-joined':
                handleUserJoined(message.payload.userId);
                break;
            case 'user-left':
                handleUserLeft(message.payload.userId);
                break;
            case 'offer':
                await handleOffer(message);
                break;
            case 'answer':
                await handleAnswer(message);
                break;
            case 'ice-candidate':
                await handleIceCandidate(message);
                break;
            default:
                console.log('Unknown message type:', message.type);
        }
    };

    ws.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
}

function sendSignal(type, payload, target = null) {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type,
            payload,
            target
        }));
    }
}
