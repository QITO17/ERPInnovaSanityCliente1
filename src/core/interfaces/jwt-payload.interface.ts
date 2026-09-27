export interface JwtPayload {
  id: string;
  correo: string;
  iat: number;
  exp: number;
}
