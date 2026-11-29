type PlayerCallback = (player: Player, senderId: string) => void;
type PlayerListCallback = (
    playerList: Record<string, { playerName: string }>,
) => void;
type GameCallBack = (packet: Packet) => void;

class BasePlinkaSDK {
    protected initListener() {
        window.addEventListener('message', (event) => {
            const packet: Packet = event.data;
            if (!packet || typeof packet === 'string') return;
            this.handlePacket(packet);
        });
    }

    protected handlePacket(packet: Packet) {}
}

class HostSDK extends BasePlinkaSDK {
    private onPlayerAddCallbacks: PlayerCallback[] = [];
    private onPlayerRemoveCallbacks: PlayerCallback[] = [];
    private onPlayerListCallbacks: PlayerListCallback[] = [];
    private onGameCallbacks: GameCallBack[] = [];

    constructor() {
        super();
        this.initListener();
    }

    protected override handlePacket(packet: Packet) {
        switch (packet.type) {
            case 'addPlayer':
                if (!packet.senderId || !packet.payload) return;

                const newPlayer: Player = {
                    playerName: packet.payload.playerName,
                    socketId: packet.senderId,
                };
                this.onPlayerAddCallbacks.forEach((cb) =>
                    cb(newPlayer, packet.senderId!),
                );
                break;
            case 'removePlayer':
                if (!packet.senderId || !packet.payload) return;

                const removedPlayer: Player = {
                    playerName:
                        packet.payload.playerName,
                    socketId: packet.senderId,
                };
                this.onPlayerRemoveCallbacks.forEach((cb) =>
                    cb(removedPlayer, packet.senderId!),
                );
                break;
            case 'playerList':
                const playerList = packet.payload || {};
                this.onPlayerListCallbacks.forEach((cb) => cb(playerList));
                break;
            default:
                this.onGameCallbacks.forEach((cb) => cb(packet));
                break;
        }
    }

    public onPlayerAdd(callback: (player: Player, senderId: string) => void) {
        this.onPlayerAddCallbacks.push(callback);
    }

    public onPlayerRemove(
        callback: (player: Player, senderId: string) => void,
    ) {
        this.onPlayerRemoveCallbacks.push(callback);
    }

    public onGamePacket(callback: (packet: Packet) => void) {
        this.onGameCallbacks.push(callback);
    }

    public sendToController(payload: object, recipient: SocketId) {
        window.top?.postMessage({ payload, recipient }, '*');
    }

    public sendToAll(payload: object) {
        window.top?.postMessage({ payload, recipient: 'all' }, '*');
    }

    public onPlayerList(callback: PlayerListCallback) {
        this.onPlayerListCallbacks.push(callback);
    }

    public playerList() {
        window.top?.postMessage('playerList', '*');
    }
}

class ControllerSDK extends BasePlinkaSDK {
    private onMessageCallbacks: ((payload: any) => void)[] = [];

    constructor() {
        super();
        this.initListener();
    }

    protected override handlePacket(packet: Packet) {
        this.onMessageCallbacks.forEach((cb) => cb(packet.payload));
    }

    public onMessage(callback: (payload: any) => void) {
        this.onMessageCallbacks.push(callback);
    }

    public sendToHost(payload: object) {
        window.top?.postMessage(payload, '*');
    }
}

export function initPlinka(role: 'host'): HostSDK;
export function initPlinka(role: 'controller'): ControllerSDK;

export function initPlinka(role: 'host' | 'controller') {
    if (role === 'controller') {
        return new ControllerSDK();
    } else if (role === 'host') {
        return new HostSDK();
    }
}
