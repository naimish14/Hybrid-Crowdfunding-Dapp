import { Request, Response, NextFunction } from "express";
import { CognitoJwtVerifier } from "aws-jwt-verify";

declare global {
  namespace Express {
    interface Request {
      user?: {
        sub: string; 
        email?: string;
        username?: string;
      };
    }
  }
}

// let verifier: ReturnType<typeof CognitoJwtVerifier.create> | null = null;

// function getVerifier() {
//   if (!verifier) {
//     const userPoolId = process.env.COGNITO_USER_POOL_ID;
//     const clientId = process.env.COGNITO_CLIENT_ID;

//     if (!userPoolId || !clientId) {
//       throw new Error(
//         "Missing Cognito configuration. Please set COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID in .env"
//       );
//     }

//     verifier = CognitoJwtVerifier.create({
//       userPoolId,
//       tokenUse: "access",
//       clientId,
//     });
//   }
//   return verifier;
// }


// export const authenticateCognito = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ) => {
//   try {
//     const authHeader = req.headers.authorization;
//     if (!authHeader?.startsWith("Bearer ")) {
//       return res.status(401).json({ error: "Missing or invalid authorization header" });
//     }

//     const token = authHeader.substring(7); 

//     const jwtVerifier = getVerifier();

//     const payload = await jwtVerifier.verify(token);

//     req.user = {
//       sub: payload.sub,
//       email: payload.email as string | undefined,
//       username: payload.username as string | undefined,
//     };

//     next();
//   } catch (err) {
//     console.error("Auth error:", err);
//     return res.status(401).json({ error: "Invalid or expired token" });
//   }
// };









let accessVerifier: ReturnType<typeof CognitoJwtVerifier.create> | null = null;
let idVerifier: ReturnType<typeof CognitoJwtVerifier.create> | null = null;

function getVerifiers() {
  if (!accessVerifier || !idVerifier) {
    const userPoolId = process.env.COGNITO_USER_POOL_ID;
    const clientId = process.env.COGNITO_CLIENT_ID;

    if (!userPoolId || !clientId) {
      throw new Error(
        "Missing Cognito configuration. Please set COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID in .env"
      );
    }

    accessVerifier = CognitoJwtVerifier.create({
      userPoolId,
      tokenUse: "access",
      clientId,
    });

    idVerifier = CognitoJwtVerifier.create({
      userPoolId,
      tokenUse: "id",
      clientId,
    });
  }
  return { accessVerifier, idVerifier };
}

export const authenticateCognito = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing or invalid authorization header" });
    }

    const token = authHeader.substring(7);
    const { accessVerifier, idVerifier } = getVerifiers();

    let payload;
    try {
      payload = await idVerifier!.verify(token);
    } catch (err) {
      payload = await accessVerifier!.verify(token);
    }

    req.user = {
      sub: payload.sub,
      email: payload.email as string | undefined,
      username: payload.username as string | undefined,
    };

    next();
  } catch (err) {
    console.error("Auth error:", err);
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};