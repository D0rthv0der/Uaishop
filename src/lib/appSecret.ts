export const TOKEN_ISSUER = "uaishop";
export const TOKEN_AUDIENCE = "uaishop-web";

export function jwtSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET ausente.");
  }
  return secret;
}
