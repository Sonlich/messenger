export interface JwtPayload {
  sub: string;
  username: string;
}

export interface AuthUser {
  id: string;
  username: string;
}
