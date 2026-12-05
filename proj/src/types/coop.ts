export interface CoopPeerState {
  id: string;
  name: string;
  accentHex?: number;
  destinationId: string;
  actorMode: 'vehicle' | 'rover' | 'lrv' | 'explorer' | 'astronaut';
  x: number;
  y: number;
  z: number;
  yaw: number;
  updatedAt: number;
}
